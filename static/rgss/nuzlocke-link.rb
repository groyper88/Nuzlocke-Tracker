# Nuzlocke Tracker live link for Pokemon Insurgence 2 (https://groyper88.github.io/Nuzlocke-Tracker)
# Runs inside the game, only looks at your Pokemon, and writes nuzlocke-link.json next to this file.
# It never changes the game, your Pokemon or your save. If anything goes wrong it stays quiet and the game goes on.
#
# The tracker's desktop app sets this up by itself. By hand: put this file in the game's folder, next to
# mkxp.json, and add this line to mkxp.json after the first {
#   "preloadScript": ["nuzlocke-link.rb"],
module NuzlockeLink
  OUT = File.join(File.dirname(File.expand_path(__FILE__)), "nuzlocke-link.json")
  EVERY = 0.5   # seconds between looks at the party and the battle
  BEAT = 5      # rewrite an unchanged file this often, so the tracker sees that the game is still open
  @seq = Time.now.to_i; # higher than in the last session
   @next = 0; @wrote = 0; @last = nil; @boxes = nil; @fresh = []; @box = 0; @battle = nil; @names = {}

  class << self
    attr_accessor :battle

    # The first of these methods that this version of the game has
    def ask(o, *names)
      names.each { |n| return o.__send__(n) if o.respond_to?(n) }
      nil
    rescue StandardError
      nil
    end
    def var(o, name); o.instance_variable_get(name); end
    def int(v); v.is_a?(Numeric) ? v.to_i : v == true ? 1 : 0; end

    def json(v)
      case v
      when nil, true, false then v.nil? ? "null" : v.to_s
      when Integer then v.to_s
      when Float then v.finite? ? v.to_s : "null"
      when Array then "[" + v.map { |x| json(x) }.join(",") + "]"
      when Hash then "{" + v.map { |k, x| json(k.to_s) + ":" + json(x) }.join(",") + "}"
      else
        s = v.to_s.dup.force_encoding("UTF-8").scrub("?")
        '"' + s.gsub(/["\\\x00-\x1f\u2028\u2029]/) { |c| format("\\u%04x", c.ord) } + '"'
      end
    end

    def name_of(kind, id)
      return nil unless id.is_a?(Integer) && id > 0
      @names[[kind, id]] ||= (Object.const_get(kind).getName(id) rescue "").to_s
    end
    def place(id)
      return nil unless id.is_a?(Integer) && id > 0
      @names[[:map, id]] ||= (Object.new.__send__(:pbGetMapNameFromId, id) rescue "").to_s
    end
    def moves(list)
      (list || []).map { |m| m && ask(m, :id) }.select { |id| id.is_a?(Integer) && id > 0 }.map { |id| [id, name_of(:PBMoves, id)] }
    end
    def pair(kind, id); id.is_a?(Integer) && id > 0 ? [id, name_of(kind, id)] : nil; end

    def mon(p, slot, party)
      m = {
        slot: slot, pid: p.personalID, species: p.species, form: int(ask(p, :form)), name: p.name, level: p.level,
        nature: ask(p, :nature), ability: pair(:PBAbilities, ask(p, :ability)), item: pair(:PBItems, p.item), moves: moves(p.moves),
        iv: p.iv, ev: p.ev, happiness: p.happiness, egg: !!(ask(p, :egg?, :isEgg?)),
        map: var(p, :@obtainMap), place: place(var(p, :@obtainMap)), met: var(p, :@obtainLevel), text: var(p, :@obtainText), mode: var(p, :@obtainMode)
      }
      m.update(hp: p.hp, status: int(p.status), stats: [p.totalhp, p.attack, p.defense, p.speed, p.spatk, p.spdef]) if party
      m
    end
    def mons(list, party, from = 0)
      out = []
      (list || []).each_with_index { |p, i| out << mon(p, from + i, party) if p && p.species.to_i > 0 }
      out
    end

    def effect(o, name)
      v = o.effects[PBEffects.const_get(name)]
      v == true || (v.is_a?(Numeric) && v > 0)
    rescue StandardError
      false
    end
    def fighter(b, party)
      p = ask(b, :pokemon)
      return nil if !p || int(b.species) == 0
      s = b.stages || []
      mon(p, (party || []).index { |x| x.equal?(p) } || 0, true).merge(
        species: b.species, form: int(ask(b, :form)), hp: b.hp, status: int(b.status), sleep: int(ask(b, :statusCount)),
        ability: pair(:PBAbilities, b.ability), item: pair(:PBItems, b.item), moves: moves(b.moves),
        types: [b.type1, b.type2].map { |t| name_of(:PBTypes, t) || (t == 0 ? (PBTypes.getName(0) rescue nil) : nil) }.compact.uniq,
        stats: [b.totalhp, b.attack, b.defense, b.speed, b.spatk, b.spdef], stages: (1..7).map { |i| int(s[i]) }
      )
    end
    def fight
      b = @battle or return nil
      both = [b.party1, b.party2]
      on = b.battlers.each_with_index.map { |x, i| x ? [i % 2, fighter(x, both[i % 2])] : nil }.compact.select { |x| x[1] }
      return nil if on.empty?
      sides = var(b, :@sides) || []
      {
        on: on, foes: mons(both[1], true), weather: int(ask(b, :pbWeather, :weather)), gravity: effect(var(b, :@field), :Gravity),
        sides: [0, 1].map { |i| [:Reflect, :LightScreen, :Spikes, :StealthRock, :Tailwind].map { |e| effect(sides[i], e) } }
      }
    end

    # One box at a time and three each look, so the game never stutters
    def look_at_box
      s = $PokemonStorage
      return unless s && !@battle
      all = s.boxes
      n = all.length
      return if n == 0
      @fresh = [] if @box == 0
      box = all[@box]
      list = ask(box, :pokemon) || var(box, :@pokemon) || []
      @fresh << mons(list, false, @box * 30)
      @box += 1
      if @box >= n
        @boxes = @fresh.flatten(1)
        @box = 0
      end
    end

    def write(now)
      t = $Trainer
      state = { party: nil }
      if t && t.party
        state = { trainer: t.id, party: mons(t.party, true), boxes: @boxes, battle: (fight rescue nil) }
      else
        @boxes = nil; @box = 0
      end
      body = json(state)
      return if body == @last && now - @wrote < BEAT
      if body != @last
        @seq += 1
      end
      File.open(OUT, "wb") { |f| f.write(%({"v":1,"family":"insurgence","code":"INSURGENCE","seq":#{@seq},#{body[1..-1]})) }
      @last = body
      @wrote = now
    end

    def tick
      now = Process.clock_gettime(Process::CLOCK_MONOTONIC)
      return if now < @next
      @next = now + EVERY
      hook_battle
      3.times { look_at_box }
      write(now)
    rescue StandardError => e
      # Halfway through loading a save, or a file the tracker is reading right now: the next look gets it
      @next = (now || 0) + 2
      note(e)
    end
    def note(e)
      return if @noted == e.message
      @noted = e.message
      File.open(OUT.sub(/\.json\z/, "-error.txt"), "wb") { |f| f.write("#{e.class}: #{e.message}\n#{(e.backtrace || []).first(5).join("\n")}\n") }
    rescue StandardError
    end

    # The battle is not in any global variable, so the link asks to be told when one starts and ends.
    # Looks again each time, because the game loads its scripts anew after a reset (F12).
    def hook_battle
      return unless defined?(::PokeBattle_Battle) && defined?($scene) && $scene
      return if ::PokeBattle_Battle.instance_method(:pbStartBattle) == @mine
      ::PokeBattle_Battle.class_eval do
        alias_method :pbStartBattle__nuzlocke_link, :pbStartBattle
        def pbStartBattle(*a, &b)
          before = NuzlockeLink.battle
          NuzlockeLink.battle = self
          pbStartBattle__nuzlocke_link(*a, &b)
        ensure
          NuzlockeLink.battle = before
        end
      end
      @mine = ::PokeBattle_Battle.instance_method(:pbStartBattle)
    end
  end
end

# This file is read before the game's own scripts, so it waits for the game's picture to be drawn.
# An alias, not prepend: the game puts its own version of update around this one the same way.
class << Graphics
  alias_method :update__nuzlocke_link, :update
  def update(*a)
    r = update__nuzlocke_link(*a)
    NuzlockeLink.tick
    r
  end
end
