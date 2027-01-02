-- Nuzlocke Tracker live link, version 1
-- Works in DeSmuME (Diamond, Pearl, Platinum, HeartGold, SoulSilver, Black, White, Black 2, White 2 and hacks of them) and mGBA (Ruby, Sapphire, Emerald, FireRed, LeafGreen and hacks of them).
-- It only READS the game's memory. It writes one file, nuzlocke-link.json, next to this script.
-- In the tracker, press "Connect game" and choose that file.

local VERSION = 1
local TICK = 30          -- frames between looks at the party (half a second)
local BOX_REST = 300     -- frames between full reads of the PC boxes
local BOX_SLICE = 4096   -- bytes of PC boxes read in one frame, so the game never stutters
local FLAG_REST = 300     -- frames between looks at which items were taken, in games where that stretch of memory also counts steps
local HEARTBEAT = 300    -- frames after which the file is rewritten even if nothing changed

-- Emulator differences ------------------------------------------------------
local HEX = {}
for i = 0, 255 do HEX[i] = string.format("%02x", i) end

local frameCount = 0
local api
if type(emu) == "userdata" or (type(callbacks) == "userdata" and type(console) == "userdata") then
  api = {
    name = "mgba",
    ready = function() return emu ~= nil end,
    hex = function(addr, len)
      local s = emu:readRange(addr, len)
      return (s:gsub(".", function(c) return HEX[c:byte()] end))
    end,
    u8 = function(a) return emu:read8(a) end,
    u16 = function(a) return emu:read16(a) end,
    u32 = function(a) return emu:read32(a) end,
    start = function(f) callbacks:add("frame", f) end,
    say = function(s) console:log(s) end
  }
elseif type(memory) == "table" and memory.readbyterange and memory.readdword then
  api = {
    name = "desmume",
    ready = function() return true end,
    hex = function(addr, len)
      local t, out = memory.readbyterange(addr, len), {}
      for i = 1, len do out[i] = HEX[t[i] % 256] end
      return table.concat(out)
    end,
    u8 = function(a) return memory.readbyte(a) % 256 end,
    u16 = function(a) return memory.readword(a) % 65536 end,
    u32 = function(a) return memory.readdword(a) % 4294967296 end,
    start = function(f) gui.register(f) end,
    say = print
  }
else
  error("Nuzlocke link: this emulator is not supported. Use DeSmuME 0.9.13 or mGBA 0.10 or newer.")
end

-- "." does not match a zero byte in Lua 5.1 patterns, but only mGBA (Lua 5.4) uses gsub above.

local function text4(addr)
  local s = ""
  for i = 0, 3 do
    local b = api.u8(addr + i)
    local c = string.char(b)
    if not c:match("%w") then return nil end
    s = s .. c
  end
  return s
end

-- Game layouts --------------------------------------------------------------
local function ndsPtr(a)
  local p = api.u32(a)
  if p >= 0x02000000 and p < 0x02400000 then return p end
end

-- Diamond, Pearl, Platinum, HeartGold and SoulSilver share one battle layout.
local function gen4Battle(base, flagAt, mons, enemy)
  local flag = api.u16(flagAt)
  if flag ~= 0x2100 and flag ~= 0x2101 then return end
  if not base then return end
  mons, enemy = base + mons, base + enemy
  local n = api.u32(enemy - 4)
  if n < 1 or n > 6 then return end
  return {
    mons = mons, monsLen = 0xC0 * 4, enemy = enemy, enemyN = n, monLen = 236,
    field = api.u32(mons - 11200), side0 = api.u32(mons - 11140), side1 = api.u32(mons - 11136),
    moves = mons - 10594, movesLen = 468 * 16
  }
end
-- A party on the DS starts with its capacity (always 6) and its size.
local function dsParty(at, size)
  if not at then return end
  local n = api.u32(at - 4)
  if api.u32(at - 8) ~= 6 or n > 6 then return end
  return at, n, size
end
local function heap(global)
  local g = ndsPtr(global)
  return g and ndsPtr(g + 0x20)
end
local function plus(base, n) return base and base + n end

-- `save` says where the event flags (one bit for everything that happens once) and the badges are, counted from the first Pokemon of the party.
local platinum = {
  save = { at = 0xF4C, len = 0x16C, badges = { -0x1E } },
  family = "platinum", codes = { CPU = true }, boxLen = 136 * 540,
  party = function() return dsParty(plus(ndsPtr(0x02101D2C), 0xD094), 236) end,
  boxes = function() return plus(ndsPtr(0x021C0794), 0xCF44) end,
  battle = function() return gen4Battle(heap(0x02000BA8), 0x0224A55A, 0x475B8, 0x4BE5C) end
}
local diamond = {
  family = "diamond", codes = { ADA = true, APA = true }, boxLen = 136 * 540,
  party = function() return dsParty(plus(heap(0x02000B70), 0x2AC), 236) end,
  boxes = function() return plus(heap(0x02000B70), 0xC318) end,
  battle = function() return gen4Battle(heap(0x02000B70), 0x0223BB38, 0x48580, 0x4CD88) end
}
local heartgold = {
  -- Sacred Gold and Storm Silver use flags far behind the official ones
  save = { at = 0x102C, len = 0x800, badges = { -0x1A, -0x15 } },
  family = "heartgold", codes = { IPK = true, IPG = true }, boxLen = 0x1000 * 18, boxPad = 16,
  party = function() return dsParty(plus(heap(0x02000BA8), 0xA8), 236) end,
  boxes = function() return plus(heap(0x02000BA8), 0xF710) end,
  battle = function() return gen4Battle(heap(0x02000BA8), 0x02246F48, 0x49E14, 0x4F068) end
}

-- Black, White and their sequels. `base` is added to every address except the battle flag.
local ACTIVE5 = { [0] = 1, [1] = 2, [2] = 3, [3] = 1 }   -- single, double, triple, rotation
local function gen5(family, codes, at)
  local function party() return dsParty(plus(at.base(), at.party), 220) end
  return {
    family = family, codes = codes, boxLen = 0x1000 * 24, boxPad = 16, party = party, save = at.save,
    boxes = function() return plus(at.base(), at.party - 0x18A08) end,
    battle = function()
      local flag = api.u16(at.flag)
      local base = at.base()
      if (flag ~= 0x2100 and flag ~= 0x2101) or not base then return end
      local enemy, n = dsParty(base + at.enemy, 220)
      if not enemy or n < 1 then return end
      -- One table per trainer: six pointers to their Pokemon, the ones on the field first, then how many they have.
      local first, trainers = base + at.trainers, 0
      while trainers < 4 do
        local count = api.u32(first + trainers * 0x1C + 0x18)
        if count < 1 or count > 6 then break end
        trainers = trainers + 1
      end
      local out = trainers > 2 and 1 or ACTIVE5[api.u8(base + at.mode)] or 1
      local active = {}
      for t = 0, trainers - 1 do
        for i = 0, out - 1 do
          local mon = ndsPtr(first + t * 0x1C + i * 4)
          local own = mon and ndsPtr(mon)
          if own then
            active[#active + 1] = '{"side":' .. (t % 2) .. ',"pid":' .. string.format("%.0f", api.u32(own)) .. ',"d":"' .. api.hex(mon, 0x140) .. '"}'
          end
        end
      end
      if #active == 0 then return end
      return { active = "[" .. table.concat(active, ",") .. "]", enemy = enemy, enemyN = n, monLen = 220 }
    end
  }
end
local BW = { party = 0x349B4, enemy = 0x6B254, trainers = 0x69838, mode = 0xA62F8, save = { at = 0x7574, len = 0x180, badges = { 0x83FC } } }
local B2W2 = { party = 0x19728, enemy = 0x53B70, trainers = 0x526A8, mode = 0x900A0, save = { at = 0x7456, len = 0x180, badges = { 0x82FC } } }
local function with(t, flag, base) return { party = t.party, enemy = t.enemy, trainers = t.trainers, mode = t.mode, save = t.save, flag = flag, base = base } end
local sequel = function() return ndsPtr(0x02000024) end
local black = gen5("black", { IRB = true }, with(BW, 0x021D0798, function() return 0x02200000 end))
local white = gen5("black", { IRA = true }, with(BW, 0x021D07B8, function() return 0x02200020 end))
local black2 = gen5("black2", { IRE = true }, with(B2W2, 0x021B5138, sequel))
local white2 = gen5("black2", { IRD = true }, with(B2W2, 0x021B5178, sequel))
local DS = { platinum, heartgold, black, white, black2, white2, diamond }

-- Game Boy Advance games ----------------------------------------------------
-- Names, stats and move data are found by searching the cartridge for text and numbers every hack keeps,
-- so a hack that moved or extended its tables still reads correctly.
local function le16(s, i) local a, b = s:byte(i, i + 1); return a + b * 256 end
local function le32(s, i) local a, b, c, d = s:byte(i, i + 3); return a + b * 256 + c * 65536 + d * 16777216 end
local function inEwram(p) return p >= 0x02000000 and p < 0x02040000 end

local bxor
if api.name == "mgba" then bxor = load("return function(a, b) return a ~ b end")() end

local function letters(text)
  return (text:gsub(".", function(c)
    local b = c:byte()
    if b >= 65 and b <= 90 then return string.char(0xBB + b - 65) end
    if b >= 97 and b <= 122 then return string.char(0xD5 + b - 97) end
    return string.char(b == 45 and 0xAE or 0)
  end))
end
local function either(text) return { letters(text:upper()), letters(text) } end

local ROM, CHUNK = 0x08000000, 0x20000
-- first = the entry to search for and its number; near = neighbours that prove a table was found.
-- Hacks rename some entries, so two or three matching neighbours are enough.
local BALLS = { [1] = "Master", [2] = "Ultra", [3] = "Great", [5] = "Safari", [6] = "Net" }
local BALLS2 = { [1] = "Pok", [2] = "Great", [3] = "Ultra", [4] = "Master", [5] = "Premier" }
local LISTS = {
  { key = "species", id = 1, first = "Bulbasaur", near = { [2] = "Ivysaur", [3] = "Venusaur", [4] = "Charmander", [5] = "Charmeleon" }, need = 3, max = 4000, gap = true },
  { key = "moves", id = 1, first = "Pound", near = { [2] = "Karate", [5] = "Mega", [6] = "Pay", [10] = "Scratch", [14] = "Swords" }, need = 4, max = 1500 },
  { key = "abilities", id = 1, first = "Stench", near = { [2] = "Drizzle", [3] = "Speed", [4] = "Battle", [5] = "Sturdy" }, need = 3, max = 1200 },
  { key = "items", id = 1, first = "Master", near = BALLS, need = 4, max = 2500 },
  { key = "items", id = 4, first = "Master", near = BALLS2, need = 4, max = 2500 },
  -- SuperMarioMon renames every ball and potion.
  { key = "items", id = 114, first = "Repel", near = { [115] = "Super", [116] = "Max", [117] = "Lure", [120] = "Escape" }, need = 4, max = 2500 },
}
for _, t in ipairs(LISTS) do
  t.first = either(t.first)
  local near = {}
  for id, w in pairs(t.near) do near[id] = either(w) end
  t.near = near
end
-- Tables of numbers have no text to look for. These rows are the same in nearly every hack; four of them at even distances prove a table.
-- Stats are HP, Attack, Defense, Speed, Sp. Atk, Sp. Def. Moves are power, type, accuracy (some hacks have a second type in between, or a power of two bytes).
local STATS = { [1] = { 45, 49, 49, 45, 65, 65 }, [4] = { 39, 52, 43, 65, 60, 50 }, [7] = { 44, 48, 65, 43, 50, 64 }, [10] = { 45, 30, 35, 45, 20, 20 },
  [13] = { 40, 35, 30, 50, 20, 20 }, [19] = { 30, 56, 35, 72, 25, 35 }, [43] = { 45, 50, 55, 30, 75, 65 }, [60] = { 40, 50, 40, 90, 40, 40 },
  [63] = { 25, 20, 15, 90, 105, 55 }, [66] = { 70, 80, 50, 35, 35, 35 }, [74] = { 40, 80, 100, 20, 30, 30 }, [92] = { 30, 35, 30, 80, 100, 35 },
  [129] = { 20, 10, 55, 80, 15, 20 }, [132] = { 48, 48, 48, 48, 48, 48 }, [133] = { 55, 55, 50, 55, 45, 65 }, [147] = { 41, 64, 45, 50, 50, 50 },
  [150] = { 106, 110, 90, 130, 154, 90 }, [151] = { 100, 100, 100, 100, 100, 100 } }
local MOVES = { [1] = { 40, 40, 0, 100 }, [53] = { 95, 90, 10, 100 }, [57] = { 95, 90, 11, 100 }, [58] = { 95, 90, 15, 100 },
  [59] = { 120, 110, 15, 70 }, [63] = { 150, 150, 0, 90 }, [85] = { 95, 90, 13, 100 }, [87] = { 120, 110, 13, 70 },
  [89] = { 100, 100, 4, 100 }, [94] = { 90, 90, 14, 100 }, [126] = { 120, 110, 10, 85 }, [127] = { 80, 80, 11, 100 },
  [157] = { 75, 75, 5, 90 }, [188] = { 90, 90, 3, 100 }, [200] = { 90, 120, 16, 100 }, [224] = { 120, 120, 6, 85 }, [247] = { 80, 80, 7, 100 } }
local ANCHORS = {}   -- text to search for -> kinds of table, and the entry number
local function anchor(kind, id, text)
  local a = ANCHORS[text] or { id = id, kinds = {} }
  a.kinds[kind] = true
  ANCHORS[text] = a
end
for id, v in pairs(STATS) do anchor("stats", id, string.char(v[1], v[2], v[3], v[4], v[5], v[6])) end
for id, v in pairs(MOVES) do
  for i = 1, 2 do
    anchor("plain", id, string.char(v[i], v[3], v[4]))
    anchor("two", id, string.char(v[i], v[3], 0, v[4]))
    anchor("wide", id, string.char(v[i], 0, v[3], v[4]))
  end
end
local function peek(at, n)
  if at < ROM or at + n > ROM + 0x02000000 then return "" end
  return emu:readRange(at, n)
end
local function starts(at, words)
  for _, w in ipairs(words) do if peek(at, #w) == w then return true end end
  return false
end

-- Complete Fire Red Upgrade hacks (Radical Red, Unbound) shrink boxed Pokemon to 58 bytes and spread 25 boxes around memory.
-- The cartridge holds the list of where each box is, starting with this address.
local BOX_LIST, SMALL = "\24\147\2\2", 58
local boxList
local function findBoxList(f)
  for _, h in ipairs(f.hits[BOX_LIST]) do
    local s, list = peek(h, 40 * 4), {}
    if #s == 160 and le32(s, 5) - le32(s, 1) == 30 * SMALL and le32(s, 9) - le32(s, 5) == 30 * SMALL then
      for i = 1, 25 do   -- the box names follow after 25
        local p = le32(s, i * 4 - 3)
        if not (p >= 0x02000000 and p < 0x02040000) then break end
        list[i] = p
      end
      return list
    end
  end
  return false
end

-- Elite Redux keeps mega and regional forms far behind the last name. They have stats but no name of their own;
-- the list of Pokedex numbers (1, 2, 3 ... for the first Pokemon) says which Pokemon each one is.
local DEX = (string.char(1, 2, 3, 4, 5, 6, 7, 8, 9, 10):gsub(".", "%0\0"))
local function addForms(f)
  local names, stats = f.tables.species, f.tables.stats
  if not names or not stats then return end
  local function empty(id) local r = peek(stats.base + id * stats.stride, stats.stride); return #r > 0 and not r:find("[^%z]") end
  if not empty(names.count) or not empty(names.count + 1) then return end
  local rows, seen = {}, names.count
  for id = names.count, 4000 do
    if not empty(id) then
      local r = peek(stats.base + id * stats.stride, 8)
      if #r < 8 or r:byte(1) == 0 or r:byte(7) > 31 or r:byte(8) > 31 then break end   -- the end of the table
      rows[#rows + 1], seen = id, id
    elseif id - seen > 600 then break end
  end
  for _, h in ipairs(f.hits[DEX]) do
    local list, first, forms, n, last = peek(h, 8000), {}, {}, 0, 0
    for id = names.count - 1, 1, -1 do first[le16(list, id * 2 - 1)] = id end
    first[0] = nil
    for _, id in ipairs(rows) do
      local same = id * 2 <= #list and first[le16(list, id * 2 - 1)]
      if same then forms[id], n, last = same, n + 1, id end
    end
    -- More than half must be a known Pokemon; other lists that start 1, 2, 3 say nothing about the forms
    if n > #rows / 2 and n > (names.known or 0) then names.forms, names.known, names.last = forms, n, last end
  end
  if names.forms then names.named, names.count = names.count, names.last + 1 end
end

-- Emerald hacks: each place has its spot on the region map and its name. The last one, Trainer Hill, is number 212.
local LAST_PLACE = "\8\4\1\1"
local finder
local function newFinder()
  local f = { at = 0, pass = 1, hits = {}, tables = {}, found = {}, size = emu:romSize() }
  for _, t in ipairs(LISTS) do for _, w in ipairs(t.first) do f.hits[w] = {} end end
  for w in pairs(ANCHORS) do f.hits[w] = {} end
  f.hits[BOX_LIST], f.hits[DEX], f.hits[LAST_PLACE] = {}, {}, {}
  return f
end
local function collect(f, words)
  local s = peek(ROM + f.at, math.min(CHUNK + 16, f.size - f.at))
  for w, found in pairs(words) do
    local i = 1
    while #found < 4000 do
      i = s:find(w, i, true)
      if not i or i > CHUNK then break end
      found[#found + 1] = ROM + f.at + i - 1
      i = i + 1
    end
  end
  f.at = f.at + CHUNK
  return f.at >= f.size
end
-- One name of a table: its text, or nil when there is none.
local function nameAt(t, id)
  if t.forms and id >= t.named then
    if not t.forms[id] then return nil end
    id = t.forms[id]
  end
  local at = t.base + id * t.stride
  if t.pointer then at = peek(at, 4); at = #at == 4 and le32(at, 1) or 0 end
  local s = peek(at, 24)
  local stop = s:find("\255", 1, true)
  if stop and stop > 1 then return s:sub(1, stop - 1) end
end
-- Past the end of a list comes other data: text that starts with a space or a small letter, or bytes that are not letters.
local function isName(s)
  local b = s:byte(1)
  if b < 0xA1 or (b >= 0xD5 and b <= 0xEE) then return false end
  for i = 1, #s do
    b = s:byte(i)
    if b ~= 0 and b ~= 0x1B and (b < 0xA1 or b > 0xF6) then return false end
  end
  return true
end
local function countNames(t)
  local n, blank, bad = 0, 0, 0
  for id = 1, t.max - 1 do
    local s = nameAt(t, id)
    if s and isName(s) then n, blank, bad = id, 0, 0
    -- SuperMarioMon blanks the names of 519 later Pokemon and puts its own creatures behind them.
    elseif t.gap and peek(t.base + id * t.stride, t.stride - 1) == ("\0"):rep(t.stride - 1) then if id - n > 600 then break end
    elseif s then bad = bad + 1; if bad > 3 then break end
    elseif not t.pointer or peek(t.base + id * t.stride, 4) ~= "\0\0\0\0" then blank = blank + 1; if blank > 60 then break end
    elseif id - n > 600 then break end   -- an empty row: Elite Redux leaves hundreds between its items
  end
  return n + 1
end
-- Hacks often leave the old table in place and use a longer copy, so keep the longest one.
local function tableAt(f, t, h, byPointer)
  for d = byPointer and 4 or 6, 420 do
    local n, left = 0, 0
    for _ in pairs(t.near) do left = left + 1 end
    for id, words in pairs(t.near) do
      if n + left < t.need then break end
      local at = h + (id - t.id) * d
      if byPointer then at = peek(at, 4); at = #at == 4 and le32(at, 1) or 0 end
      if starts(at, words) then n = n + 1 end
      left = left - 1
    end
    if n >= t.need then
      local new = { base = h - t.id * d, stride = d, pointer = byPointer, max = t.max, gap = t.gap and not byPointer }
      new.count = countNames(new)
      local old = f.tables[t.key]
      if not old or new.count > old.count then f.tables[t.key] = new end
      return
    end
  end
end
local function pointerText(h) return string.char(h % 256, math.floor(h / 256) % 256, math.floor(h / 65536) % 256, math.floor(h / 16777216)) end
local function resolve(f, byPointer)
  for _, t in ipairs(LISTS) do
    if not byPointer or not f.found[t.key] then
      for _, w in ipairs(t.first) do
        for i, h in ipairs(f.hits[w]) do
          if i > 300 then break end
          if byPointer then for _, q in ipairs(f.pointers[pointerText(h)] or {}) do tableAt(f, t, q, true) end
          else tableAt(f, t, h, false) end
        end
      end
    end
  end
end
local function countRows(t, kind)
  local n = 0
  for id = 1, 2600 do
    local r = peek(t.base + id * t.stride, math.min(t.stride, 16))
    if #r < 6 then break end
    local ok
    if kind == "stats" then ok = r:byte(7) < 32 and r:byte(8) < 32
    else
      local type, acc = 2, 3
      if kind == "wide" then type, acc = 3, 4 elseif kind == "two" then acc = 4 end
      ok = r:byte(type) < 32 and r:byte(acc) <= 101 and r:byte(acc + 1) <= 64
    end
    if not ok then break end
    n = id
  end
  return n
end
local function resolveRows(f)
  for _, kind in ipairs({ "stats", "plain", "two", "wide" }) do
    local hits, votes, most = {}, {}, 0
    for w, a in pairs(ANCHORS) do
      if a.kinds[kind] then for _, h in ipairs(f.hits[w]) do hits[#hits + 1] = { at = h, id = a.id } end end
    end
    table.sort(hits, function(a, b) if a.at ~= b.at then return a.at < b.at end return a.id < b.id end)
    for i, a in ipairs(hits) do
      for j = i + 1, #hits do
        local b = hits[j]
        local gap, n = b.at - a.at, b.id - a.id
        if gap > 60000 then break end
        if n > 0 and gap % n == 0 and gap / n >= 8 and gap / n <= 420 then
          local d = math.floor(gap / n)
          local base = a.at - a.id * d
          local v = votes[base .. ":" .. d] or { base = base, stride = d, n = 0 }
          v.n = v.n + 1
          votes[base .. ":" .. d] = v
          if v.n > most then most = v.n end
        end
      end
    end
    -- k matching rows give k * (k - 1) / 2 matching pairs, so 10 votes are five rows
    local key = kind == "stats" and "stats" or "movedata"
    for _, v in pairs(votes) do
      local old = f.tables[key]
      if v.n >= 10 and v.n * 3 >= most and not (old and old.votes > v.n * 3) then
        v.votes, v.count = v.n, countRows(v, kind)
        if not old or v.count > old.count or v.votes > old.votes * 3 then f.tables[key] = v end
      end
    end
  end
end
local function namesJson(t)
  local out = {}
  for id = 0, t.count - 1 do
    out[#out + 1] = ((nameAt(t, id) or ""):gsub(".", function(c) return HEX[c:byte()] end)) .. "ff"
  end
  return '"' .. table.concat(out) .. '"'
end
local function rowsJson(t, n)
  -- Only the start of each row matters; new hacks have rows of over 200 bytes.
  local keep, out = math.min(t.stride, 48), {}
  for id = 0, n - 1 do out[#out + 1] = api.hex(t.base + id * t.stride, keep) end
  return '{"size":' .. keep .. ',"d":"' .. table.concat(out) .. '"}'
end
-- FireRed hacks change the place names in the game's own list. Version 1.1 keeps it slightly further on.
local function placesJson(f)
  local id = peek(ROM + 0xAC, 3)
  if id == "BPE" then
    for _, h in ipairs(f.hits[LAST_PLACE]) do
      local s, ok = peek(h - 212 * 8, 213 * 8), true
      for i = 0, 212 do
        local at = i * 8 + 1
        if #s < 1704 or s:byte(at) > 63 or s:byte(at + 1) > 31 or s:byte(at + 2) > 8 or s:byte(at + 3) > 8 or le32(s, at + 4) < ROM or le32(s, at + 4) >= ROM + 0x02000000 then ok = false; break end
      end
      if ok then return namesJson({ base = h - 212 * 8 + 4, stride = 8, pointer = true, count = 213 }) end
    end
    return "null"
  end
  if id ~= "BPR" then return "null" end
  local t = { base = api.u8(ROM + 0xBC) == 0 and 0x083F1CAC or 0x083F1D1C, stride = 4, pointer = true, count = 109 }
  for i = 0, 108 do if not nameAt(t, i) then return "null" end end
  return namesJson(t)
end
--- One step per frame. Returns the finished JSON once.
local function stepFinder(f)
  if f.done then return f.done end
  if f.pass == 1 then
    if not collect(f, f.hits) then return end
    boxList = findBoxList(f)
    resolve(f, false)
    -- A handful of names in a row is a piece of loose text, not the real list
    for key, t in pairs(f.tables) do if t.count < 40 then f.tables[key] = nil end end
    for key in pairs(f.tables) do f.found[key] = true end
    f.pass, f.at, f.pointers = 2, 0, {}
    local any = false
    for _, t in ipairs(LISTS) do
      if not f.tables[t.key] then
        for _, w in ipairs(t.first) do
          for i, h in ipairs(f.hits[w]) do
            if i > 60 then break end
            f.pointers[pointerText(h)] = {}
            any = true
          end
        end
      end
    end
    if not any then f.pass = 3 end
    return
  end
  if f.pass == 2 then
    if collect(f, f.pointers) then resolve(f, true); f.pass = 3 end
    return
  end
  if f.pass == 3 then resolveRows(f); addForms(f); f.pass, f.parts = 4, {}; return end
  local todo = { "species", "moves", "abilities", "items" }
  local key = todo[#f.parts + 1]
  if key then
    local t = f.tables[key]
    f.parts[#f.parts + 1] = '"' .. key .. '":' .. (t and namesJson(t) or "null")
    return
  end
  local stats, moves, species = f.tables.stats, f.tables.movedata, f.tables.species
  -- When names live inside the rows or are reached through them, the rows are the table the names were found in.
  if f.tables.moves and f.tables.moves.pointer and f.tables.moves.stride > 8 then moves = f.tables.moves end
  f.done = '{"names":{' .. table.concat(f.parts, ",") .. ',"places":' .. placesJson(f) .. '},"stats":' .. (stats and rowsJson(stats, species and species.count or 1) or "null")
    .. ',"movedata":' .. (moves and rowsJson(moves, f.tables.moves and f.tables.moves.count or 1) or "null") .. "}"
  return f.done
end

--- Is there a scrambled party Pokemon at position i (from 1) of a memory dump?
local function monIn(s, i)
  if i + 99 > #s then return false end
  local level = s:byte(i + 84)
  if level < 1 or level > 100 then return false end
  local hp, max = le16(s, i + 86), le16(s, i + 88)
  if max < 1 or max > 1500 or hp > max then return false end
  for k = 90, 98, 2 do local v = le16(s, i + k); if v < 1 or v > 1500 then return false end end
  local key, sum = bxor(le32(s, i), le32(s, i + 4)), 0
  if le32(s, i) == 0 and key == 0 then return false end
  for k = 32, 76, 4 do
    local v = bxor(le32(s, i + k), key)
    sum = sum + v % 65536 + math.floor(v / 65536)
  end
  return sum % 65536 == le16(s, i + 28)
end

-- Hacks rebuilt from Emerald's source put everything somewhere new, so look for it in memory.
local spot = {}
-- Elite Redux since 2.5 keeps a Pokemon unscrambled in 76 bytes (52 in a box), with no checksum. Everything has to look right instead.
local BARE, BARE_BOX, BARE_BOXES = 76, 52, 26
local function bareMon(s, i)
  if s:byte(i + 61) ~= 0xFF or le32(s, i) == 0 then return false end
  local level, max = s:byte(i + 60), le16(s, i + 64)
  if level < 1 or level > 100 or max < 10 or max > 999 or le16(s, i + 62) > max or le16(s, i + 16) == 0 then return false end
  if le16(s, i + 8) % 2048 == 0 or s:byte(i + 38) == 0xFF or s:byte(i + 38) == 0 then return false end
  for k = 66, 74, 2 do local v = le16(s, i + k); if v < 3 or v > 999 then return false end end
  return true
end
-- Three save pointers sit next to each other: places, trainer, then the boxes. The trainer's block is the lowest in memory, the boxes the highest.
local function findBoxes(w)
  for i = 1, #w - 11, 4 do
    local a, b, c = le32(w, i), le32(w, i + 4), le32(w, i + 8)
    if inEwram(a) and inEwram(b) and inEwram(c) and a % 4 == 0 and c % 4 == 0 and a - b > 0x900 and a - b < 0x2000 and c - a > 0x2000 and c - a < 0x6000 and c + 80 * 420 < 0x02040000 then
      spot.boxes = 0x03000000 + i + 7
      return a, c
    end
  end
end
local function findBare(e, w)
  -- The save holds a second, older copy of the party. The game points at the start of that save block.
  local from, to = findBoxes(w)
  for i = 1, #e - BARE * 12, 4 do
    if bareMon(e, i) then
      local at = 0x02000000 + i - 1
      if not (from and at >= from and at < to) then
        spot.party, spot.size = at, BARE
        return at
      end
    end
  end
end
local function findParty()
  local e, w = emu:readRange(0x02000000, 0x40000), emu:readRange(0x03000000, 0x8000)
  local found
  local copies = {}
  for i = 1, #w - 3, 4 do
    local p = le32(w, i)
    if inEwram(p) and p + 0x238 < 0x02040000 and p % 4 == 0 and monIn(e, p - 0x02000000 + 0x238 + 1) then
      copies[p + 0x238] = i
    end
  end
  local skip = 0
  for i = 1, #e - 100, 4 do
    if i >= skip and monIn(e, i) then
      local at = 0x02000000 + i - 1
      if copies[at] then skip = i + 600
      else found = at; break end
    end
  end
  if not found then return findBare(e, w) end
  spot.party = found
  -- Emerald Rogue keeps extra bytes behind each party Pokemon.
  spot.size = 100
  local i = found - 0x02000000 + 1
  if not monIn(e, i + 100) then
    for d = 104, 160, 4 do if monIn(e, i + d) then spot.size = d; break end end
  end
  return found
end
local function ewramMon(at)
  if spot.size == BARE then return bareMon(emu:readRange(at, BARE), 1) end
  return monIn(emu:readRange(at, 100), 1)
end
local function scanBare(b, n)
  -- A fighter starts with its personality value; species and Attack follow at 16. The stat stages sit 17 bytes in front of the name.
  local e = emu:readRange(0x02000000, 0x40000)
  local function fighter(mon)
    local pid, i, best = emu:readRange(mon, 4), 1, nil
    while true do
      i = e:find(pid, i, true)
      if not i then return best end
      if i % 4 == 1 and i + 0x70 < #e and le16(e, i + 16) > 0 and le16(e, i + 16) < 4096 and e:sub(i + 12, i + 15) == emu:readRange(mon + 4, 4) then
        local name = e:find(emu:readRange(mon + 38, 4), i + 0x38, true)
        if name and name < i + 0x60 and name - 2 > i then
          local ok = e:byte(name - 2) == api.u8(mon + 60)
          for k = 17, 10, -1 do ok = ok and e:byte(name - k) <= 12 end
          if ok then best = 0x02000000 + i - 1 end
        end
      end
      i = i + 1
    end
  end
  local mine, foe
  for k = 0, n - 1 do mine = mine or fighter(b + k * BARE) end
  for k = 6, 11 do if not foe and ewramMon(b + k * BARE) then foe = fighter(b + k * BARE) end end
  if mine and foe and foe > mine and foe - mine < 0x100 then
    spot.mons, spot.step = mine, foe - mine
    return true
  end
end
local function scanBattle(b, n, enemy)
  if spot.size == BARE then return scanBare(b, n) end
  -- A fighter's structure starts with its species and then the same five stats as in the party.
  local e = emu:readRange(0x02000000, 0x40000)
  local function fighter(mon)
    local want = emu:readRange(mon + 90, 10)
    local i = 1
    while true do
      i = e:find(want, i, true)
      if not i then return end
      local at = i - 2
      if at > 0 and at % 4 == 1 and at + 0x80 < #e then
        local ok = le16(e, at) > 0
        for k = 0x18, 0x1F do ok = ok and e:byte(at + k) <= 12 end
        if ok and e:find(emu:readRange(mon, 4), at + 0x40, true) and e:find(emu:readRange(mon, 4), at + 0x40, true) < at + 0x80 then return 0x02000000 + at - 1 end
      end
      i = i + 1
    end
  end
  local mine, foe
  for k = 0, n - 1 do mine = mine or fighter(b + k * spot.size) end
  for k = 0, 5 do local m = enemy + k * spot.size; if not foe and ewramMon(m) then foe = fighter(m) end end
  if mine and foe and foe > mine and foe - mine < 0x200 then
    spot.mons, spot.step = mine, foe - mine
    return true
  end
end
-- The game's main structure: seven callbacks, then a counter that goes up every frame. Its "in battle" flag is at a fixed distance.
local function findMain()
  local w = emu:readRange(0x03000000, 0x8000)
  local function fn(v) return v == 0 or (v >= 0x08000000 and v < 0x0A000000 and v % 2 == 1) end
  for i = 1, #w - 0x440, 4 do
    if le32(w, i + 4) ~= 0 and le32(w, i + 12) ~= 0 and le32(w, i + 0x1C) < 0x10000 then
      local ok = true
      for k = 0, 6 do if not fn(le32(w, i + k * 4)) then ok = false; break end end
      if ok then
        local at = 0x03000000 + i - 1
        spot.maybe = spot.maybe or {}
        local now, old = le32(w, i + 0x24), spot.maybe[at]
        if old and now > old.v and now - old.v <= frameCount - old.f + 2 and now - old.v >= (frameCount - old.f) / 3 then spot.main = at; return end
        spot.maybe[at] = { v = now, f = frameCount }
      end
    end
  end
end

local function countMons(at, size)
  local n = 0
  while n < 6 and api.u32(at + n * size) ~= 0 do n = n + 1 end
  return n
end
local rebuilt = {
  family = "gba", boxLen = 80 * 420, gba = true, noField = true,
  party = function()
    if spot.party and not ewramMon(spot.party) then spot.miss = (spot.miss or 0) + 1; if spot.miss > 6 then spot = {} end; return end
    spot.miss = 0
    if not spot.party then findParty() end
    if not spot.party then return end
    if spot.size == 100 and api.u32(spot.party + 100) ~= 0 and not ewramMon(spot.party + 100) then findParty() end
    return spot.party, countMons(spot.party, spot.size), spot.size
  end,
  boxes = function()
    if not spot.boxes then findBoxes(emu:readRange(0x03000000, 0x8000)) end
    local p = spot.boxes and api.u32(spot.boxes)
    return p and inEwram(p) and p + 4 or nil
  end,
  -- Every rebuilt hack keeps its event flags somewhere else in this stretch; the tracker knows where.
  flags = function()
    if spot.boxes then return spot.boxes - 8, 0xE00, 0xE00, FLAG_REST end
  end,
  battle = function()
    if not spot.main then findMain() end
    if not spot.party or (spot.main and math.floor(api.u8(spot.main + 0x439) / 2) % 2 == 0) then return end
    if spot.size == 100 and not ewramMon(spot.party + 600) then
      -- With one Pokemon in the party the gap between two is unknown. The other party starts six gaps further.
      for d = 104, 160, 4 do if ewramMon(spot.party + 6 * d) then spot.size = d; break end end
    end
    local enemy = spot.party + 6 * spot.size
    -- SuperMarioMon keeps two more parties in between.
    if spot.size == 100 and not ewramMon(enemy) and ewramMon(enemy + 1200) then enemy = enemy + 1200 end
    local n = countMons(enemy, spot.size)
    if n == 0 or not ewramMon(enemy) then return end
    if not spot.mons and not scanBattle(spot.party, countMons(spot.party, spot.size), enemy) then return end
    return { mons = spot.mons, step = spot.step, monsLen = spot.step * 4, enemy = enemy, enemyN = n, monLen = spot.size }
  end
}

local function fixed(o)
  return {
    family = "gba", boxLen = o.boxLen or 80 * 420, gba = true, party = function()
      local n = api.u8(o.count)
      if n > 6 then return end
      return o.party, n, 100
    end,
    boxes = function()
      if o.storage then return o.storage end
      if boxList == nil then return end
      if boxList then return boxList[1], boxList end
      local p = api.u32(o.storagePtr)
      if inEwram(p) then return p + 4 end
    end,
    -- The pointer to the save block with the event flags is two before the one to the boxes. Hacks with the Complete Fire Red Upgrade have more flags elsewhere.
    flags = function()
      if o.block then return o.block, o.flagsAt, 0x12C, TICK, nil, true end
      if not o.flagsAt or boxList == nil then return end
      return o.storagePtr - 8, o.flagsAt, 0x12C, TICK, boxList and 0x0203B174 or nil
    end,
    battle = function()
      if math.floor(api.u8(o.inBattle) / 2) % 2 == 0 then return end
      local n = countMons(o.enemy, 100)
      if n == 0 then return end
      return {
        mons = o.mons, step = 0x58, monsLen = 0x58 * 4, enemy = o.enemy, enemyN = n, monLen = 100, battlers = api.u8(o.battlers),
        field = api.u16(o.weather), side0 = api.u16(o.side), side1 = api.u16(o.side + 2)
      }
    end
  }
end
local emerald = fixed({ count = 0x020244E9, party = 0x020244EC, enemy = 0x02024744, storagePtr = 0x03005D94, flagsAt = 0x1270, inBattle = 0x030022C0 + 0x439,
  mons = 0x02024084, battlers = 0x0202406C, weather = 0x020243CC, side = 0x0202428E })
local firered = fixed({ count = 0x02024029, party = 0x02024284, enemy = 0x0202402C, storagePtr = 0x03005010, flagsAt = 0xEE0, inBattle = 0x030030F0 + 0x439,
  mons = 0x02023BE4, battlers = 0x02023BCC, weather = 0x02023F1C, side = 0x02023DDE })
local ruby = fixed({ count = 0x03004350, party = 0x03004360, enemy = 0x030045C0, storage = 0x020300A4, flagsAt = 0x1220, block = 0x02025734, inBattle = 0x03001770 + 0x43D,
  mons = 0x02024A80, battlers = 0x02024A68, weather = 0x02024DB8, side = 0x02024C7A })
-- Emerald's own move table is still in place in hacks that edit the finished game, such as Emerald Kaizo.
local function emeraldInPlace()
  for i = 1, 40 do
    local m = 0x0831C898 + i * 12
    local pp = api.u8(m + 4)
    if api.u8(m + 2) > 17 or api.u8(m + 3) > 100 or pp < 1 or pp > 40 then return false end
  end
  return true
end

local function detect()
  if api.name == "desmume" then
    local code = text4(0x027FFE0C)
    if not code then return end
    for _, g in ipairs(DS) do
      if g.codes[code:sub(1, 3)] then return g, code end
    end
    -- Hacks can change the game code (Platinum Kaizo says JAK7), so an unknown code is fine as long as
    -- a Pokemon party is exactly where one of the games keeps it.
    for _, g in ipairs(DS) do
      local _, n = g.party()
      if n and n > 0 then return g, code end
    end
    return nil, code
  end
  local code = text4(0x080000AC)
  if not code then return end
  local g = code:sub(1, 3)
  if g == "BPR" or g == "BPG" then return firered, code end
  if g == "AXV" or g == "AXP" then return ruby, code end
  if g == "BPE" and emeraldInPlace() then return emerald, code end
  if emu:romSize() >= 0x01000000 and api.u8(0x080000B2) == 0x96 then return rebuilt, code end
  return nil, code
end

-- Output --------------------------------------------------------------------
local function here()
  local src = debug and debug.getinfo and debug.getinfo(1, "S").source or ""
  if src:sub(1, 1) == "@" then src = src:sub(2) end
  return src:match("^(.*[/\\])") or ""
end
local PATH = here() .. "nuzlocke-link.json"

local seq, lastWrite, warned = 0, -10000, false
local last = { party = nil, battle = nil, boxes = nil, status = nil }
local written

local function save(body)
  seq = seq + 1
  local f, err = io.open(PATH, "w")
  if not f then
    if not warned then
      api.say("Nuzlocke link: cannot write " .. PATH .. " (" .. tostring(err) .. "). Move this script to a folder you can write to.")
      warned = true
    end
    return
  end
  f:write('{"v":', VERSION, ',"seq":', seq, ',"emu":"', api.name, '",', body, "}")
  f:close()
  lastWrite, written = frameCount, body
end

local function monsJson(at, n, size)
  return '{"n":' .. n .. ',"size":' .. size .. ',"d":"' .. (n > 0 and api.hex(at, n * size) or "") .. '"}'
end

local movesCache
local function battleJson(game)
  local b = game.battle()
  if not b then movesCache = nil; return "null" end
  if b.active then
    return '{"active":' .. b.active .. ',"enemy":' .. monsJson(b.enemy, b.enemyN, b.monLen) .. "}"
  end
  if b.moves and not movesCache then movesCache = api.hex(b.moves, b.movesLen) end
  return '{"mons":"' .. api.hex(b.mons, b.monsLen) .. '","enemy":' .. monsJson(b.enemy, b.enemyN, b.monLen)
    .. (b.step and ',"step":' .. b.step or "") .. ',"battlers":' .. (b.battlers or "null") .. ',"field":' .. (b.field and string.format("%.0f", b.field) or "null")
    .. ',"sides":' .. (b.side0 and string.format("[%.0f,%.0f]", b.side0, b.side1) or "null")
    .. ',"moves":' .. (movesCache and '"' .. movesCache .. '"' or "null") .. "}"
end

local game, code, rom
local box = { at = nil, off = 0, parts = {}, wait = 0 }

local function stepBoxes()
  if box.wait > 0 then box.wait = box.wait - 1; return end
  local at, list = game.boxes()
  if not at then box.off, box.parts, box.wait = 0, {}, 60; return end
  if at ~= box.at then box.at, box.off, box.parts = at, 0, {} end   -- the save moved: start again
  local total = spot.size == BARE and BARE_BOX * 30 * BARE_BOXES or game.boxLen
  if list then
    -- One small box per frame.
    total = #list * 30 * SMALL
    box.parts[#box.parts + 1] = api.hex(list[#box.parts + 1], 30 * SMALL)
    box.off = box.off + 30 * SMALL
  else
    local len = math.min(BOX_SLICE, total - box.off)
    box.parts[#box.parts + 1] = api.hex(at + box.off, len)
    box.off = box.off + len
  end
  if box.off >= total then
    last.boxes = table.concat(box.parts)
    box.off, box.parts, box.wait = 0, {}, BOX_REST
  end
end

-- Event flags: one bit for everything that happens once, such as taking an item.
local flagsSeen, flagsNext = nil, 0
local function flagsJson(game, party)
  local own = game.save
  if own then
    if frameCount >= flagsNext then
      local n = 0
      for _, at in ipairs(own.badges) do
        local b = api.u8(party + at)
        while b > 0 do n = n + b % 2; b = math.floor(b / 2) end
      end
      flagsNext = frameCount + 60
      flagsSeen = '{"at":0,"badges":' .. n .. ',"d":"' .. api.hex(party + own.at, own.len) .. '"}'
    end
    return flagsSeen
  end
  if not game.flags then return "null" end
  if frameCount >= flagsNext then
    local ptr, at, len, rest, more, fixedBlock = game.flags()
    local p = ptr and (fixedBlock and ptr or api.u32(ptr))
    if not p or not inEwram(p) or p + at + len > 0x02040000 then return flagsSeen or "null" end
    flagsNext = frameCount + rest
    flagsSeen = '{"at":' .. at .. ',"d":"' .. api.hex(p + at, len) .. '"' .. (more and ',"more":"' .. api.hex(more, 0x200) .. '"' or "") .. "}"
  end
  return flagsSeen
end

local function onFrame()
  frameCount = frameCount + 1
  if not api.ready() then return end
  if game then stepBoxes() end
  if game and game.gba then
    finder = finder or newFinder()
    rom = stepFinder(finder)
  end
  if frameCount % TICK ~= 0 then return end

  local g, c = detect()
  if g ~= game or c ~= code then
    game, code, rom, finder, boxList, spot = g, c, nil, nil, nil, {}
    last.boxes, box.at, box.off, box.parts, box.wait = nil, nil, 0, {}, 0
    flagsSeen, flagsNext = nil, 0
    if game then api.say("Nuzlocke link: reading " .. code .. " as " .. game.family .. ".")
    elseif code then api.say("Nuzlocke link: this game (" .. code .. ") is not supported.") end
  end

  local body
  if not game then
    body = '"code":"' .. (code or "") .. '","family":null'
  else
    local at, n, size = game.party()
    body = '"code":"' .. code .. '","family":"' .. game.family .. '","party":' .. (at and monsJson(at, n, size) or "null")
      .. ',"battle":' .. (at and battleJson(game) or "null")
      .. ',"boxes":' .. (last.boxes and '"' .. last.boxes .. '"' or "null")
      .. ',"flags":' .. (at and n > 0 and flagsJson(game, at) or "null")
      .. (game.boxPad and ',"boxPad":' .. game.boxPad or "") .. (game.gba and (boxList and ',"boxSize":' .. SMALL or spot.size == BARE and ',"boxSize":' .. BARE_BOX) or "") .. ',"rom":' .. (rom or "null")
  end
  if body ~= written or frameCount - lastWrite >= HEARTBEAT then save(body) end
end

api.start(onFrame)
api.say("Nuzlocke link is running. In the tracker, press Connect game and choose:")
api.say(PATH)
