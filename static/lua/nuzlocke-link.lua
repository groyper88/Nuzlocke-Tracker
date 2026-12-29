-- Nuzlocke Tracker live link, version 1
-- Works in DeSmuME (Pokemon Platinum and hacks of it) and mGBA (Pokemon Emerald and hacks that keep its layout).
-- It only READS the game's memory. It writes one file, nuzlocke-link.json, next to this script.
-- In the tracker, press "Connect game" and choose that file.

local VERSION = 1
local TICK = 30          -- frames between looks at the party (half a second)
local BOX_REST = 300     -- frames between full reads of the PC boxes
local BOX_SLICE = 4096   -- bytes of PC boxes read in one frame, so the game never stutters
local HEARTBEAT = 300    -- frames after which the file is rewritten even if nothing changed

-- Emulator differences ------------------------------------------------------
local HEX = {}
for i = 0, 255 do HEX[i] = string.format("%02x", i) end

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

local platinum = {
  family = "platinum", boxLen = 136 * 540,
  party = function()
    local base = ndsPtr(0x02101D2C)
    if not base then return end
    local at = base + 0xD094
    local n = api.u32(at - 4)
    if api.u32(at - 8) ~= 6 or n > 6 then return end   -- capacity is always 6
    return at, n, 236
  end,
  boxes = function()
    local base = ndsPtr(0x021C0794)
    return base and base + 0xCF44
  end,
  battle = function()
    local flag = api.u16(0x0224A55A)
    if flag ~= 0x2100 and flag ~= 0x2101 then return end
    local g = ndsPtr(0x02000BA8)
    local base = g and ndsPtr(g + 0x20)
    if not base then return end
    local mons = base + 0x475B8
    local enemy = base + 0x4BE5C
    local n = api.u32(enemy - 4)
    if n < 1 or n > 6 then return end
    return {
      mons = mons, monsLen = 0xC0 * 4, enemy = enemy, enemyN = n, monLen = 236,
      field = api.u32(mons - 11200), side0 = api.u32(mons - 11140), side1 = api.u32(mons - 11136),
      moves = mons - 10594, movesLen = 468 * 16
    }
  end
}

local emerald = {
  family = "emerald", boxLen = 80 * 420,
  rom = { moves = 0x0831C898, movesLen = 355 * 12, species = 0x083203CC, speciesLen = 412 * 28 },
  -- Hacks rebuilt from source move everything, so check the move table is where Emerald keeps it.
  known = function()
    for i = 1, 40 do
      local m = 0x0831C898 + i * 12
      local pp = api.u8(m + 4)
      if api.u8(m + 2) > 17 or api.u8(m + 3) > 100 or pp < 1 or pp > 40 then return false end
    end
    return true
  end,
  party = function()
    local n = api.u8(0x020244E9)
    if n > 6 then return end
    return 0x020244EC, n, 100
  end,
  boxes = function()
    local p = api.u32(0x03005D94)
    if p >= 0x02000000 and p < 0x02040000 then return p + 4 end
  end,
  battle = function()
    if math.floor(api.u8(0x030022C0 + 0x439) / 2) % 2 == 0 then return end
    local n = 0
    for i = 0, 5 do if api.u32(0x02024744 + i * 100) ~= 0 then n = i + 1 end end
    if n == 0 then return end
    return {
      mons = 0x02024084, monsLen = 0x58 * 4, enemy = 0x02024744, enemyN = n, monLen = 100,
      battlers = api.u8(0x0202406C),
      field = api.u16(0x020243CC), side0 = api.u16(0x0202428E), side1 = api.u16(0x02024290)
    }
  end
}

local function detect()
  if api.name == "desmume" then
    local code = text4(0x027FFE0C)
    -- Platinum Kaizo changes the game code (it says JAK7), so an unknown code is fine as long as
    -- the party is exactly where Platinum keeps it.
    if code == "CPUE" or (code and platinum.party()) then return platinum, code end
    return nil, code
  end
  local code = text4(0x080000AC)
  if code == "BPEE" and emerald.known() then return emerald, code end
  return nil, code
end

-- Output --------------------------------------------------------------------
local function here()
  local src = debug and debug.getinfo and debug.getinfo(1, "S").source or ""
  if src:sub(1, 1) == "@" then src = src:sub(2) end
  return src:match("^(.*[/\\])") or ""
end
local PATH = here() .. "nuzlocke-link.json"

local seq, frames, lastWrite, warned = 0, 0, -10000, false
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
  lastWrite, written = frames, body
end

local function monsJson(at, n, size)
  return '{"n":' .. n .. ',"d":"' .. (n > 0 and api.hex(at, n * size) or "") .. '"}'
end

local movesCache
local function battleJson(game)
  local b = game.battle()
  if not b then movesCache = nil; return "null" end
  if b.moves and not movesCache then movesCache = api.hex(b.moves, b.movesLen) end
  return '{"mons":"' .. api.hex(b.mons, b.monsLen) .. '","enemy":' .. monsJson(b.enemy, b.enemyN, b.monLen)
    .. ',"battlers":' .. (b.battlers or "null") .. ',"field":' .. string.format("%.0f", b.field)
    .. ',"sides":[' .. string.format("%.0f,%.0f", b.side0, b.side1) .. ']'
    .. ',"moves":' .. (movesCache and '"' .. movesCache .. '"' or "null") .. "}"
end

local game, code, rom
local box = { at = nil, off = 0, parts = {}, wait = 0 }

local function stepBoxes()
  if box.wait > 0 then box.wait = box.wait - 1; return end
  local at = game.boxes()
  if not at then box.off, box.parts, box.wait = 0, {}, 60; return end
  if at ~= box.at then box.at, box.off, box.parts = at, 0, {} end   -- the save moved: start again
  local len = math.min(BOX_SLICE, game.boxLen - box.off)
  box.parts[#box.parts + 1] = api.hex(at + box.off, len)
  box.off = box.off + len
  if box.off >= game.boxLen then
    last.boxes = table.concat(box.parts)
    box.off, box.parts, box.wait = 0, {}, BOX_REST
  end
end

local function onFrame()
  frames = frames + 1
  if not api.ready() then return end
  if game then stepBoxes() end
  if frames % TICK ~= 0 then return end

  local g, c = detect()
  if g ~= game or c ~= code then
    game, code, rom = g, c, nil
    last.boxes, box.at, box.off, box.parts, box.wait = nil, nil, 0, {}, 0
    if game then api.say("Nuzlocke link: reading " .. code .. " as " .. game.family .. ".")
    elseif code then api.say("Nuzlocke link: this game (" .. code .. ") is not supported yet.") end
  end

  local body
  if not game then
    body = '"code":"' .. (code or "") .. '","family":null'
  else
    if game.rom and not rom then
      rom = '{"moves":"' .. api.hex(game.rom.moves, game.rom.movesLen) .. '","species":"' .. api.hex(game.rom.species, game.rom.speciesLen) .. '"}'
    end
    local at, n, size = game.party()
    body = '"code":"' .. code .. '","family":"' .. game.family .. '","party":' .. (at and monsJson(at, n, size) or "null")
      .. ',"battle":' .. (at and battleJson(game) or "null")
      .. ',"boxes":' .. (last.boxes and '"' .. last.boxes .. '"' or "null")
      .. ',"rom":' .. (rom or "null")
  end
  if body ~= written or frames - lastWrite >= HEARTBEAT then save(body) end
end

api.start(onFrame)
api.say("Nuzlocke link is running. In the tracker, press Connect game and choose:")
api.say(PATH)
