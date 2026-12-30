# A made-up Insurgence, with the parts the link script and the save reader touch. Usage: ruby insurgence-game.rb <link script> <folder>
# Writes nuzlocke-link-*.json (title screen, on the map, in battle, after it) and Game.rxdata.
require "fileutils"
script, dir = ARGV
class PokeBattle_Pokemon
  attr_accessor :name, :species, :item, :moves, :iv, :ev, :happiness, :hp, :totalhp, :attack, :defense, :speed, :spatk, :spdef, :status, :personalID, :exp, :form
  def level; 101; end
  def nature; @personalID % 25; end
  def ability; 169; end
  def egg?; @eggsteps > 0; end
end
class PBMove; attr_reader :id; def initialize(id); @id = id; end; end
class PokeBattle_Trainer; attr_accessor :party, :id; def initialize; @id = 7; end; end
class PokemonBox; attr_reader :pokemon; def initialize(l); @pokemon = l; end; end
class PokemonStorage; attr_reader :boxes; def initialize(b); @boxes = b; end; end
class Game_Map; attr_accessor :me; end
class Scene_Map; end
module PBMoves; def self.getName(i); i == 9999 ? "Brand New Move" : "x"; end; end
module PBItems; def self.getName(i); "x"; end; end
module PBAbilities; def self.getName(i); "x"; end; end
module PBTypes; def self.getName(i); %w[Normal Fighting Flying Poison Ground Rock Bug Ghost Steel ??? Fire Water Grass Electric Psychic Ice][i]; end; end
module PBEffects; Reflect = 1; LightScreen = 2; Spikes = 3; StealthRock = 4; Tailwind = 5; Gravity = 6; end
def pbGetMapNameFromId(id); id == 1 ? "Victory Road - Volcanic" : "Route 3"; end
def make(pid, species, name, egg: 0, form: 0, map: 140, text: nil, moves: [604, 86])
  p = PokeBattle_Pokemon.new
  { form: form, obtainMap: map, obtainText: text, obtainMode: 0, obtainLevel: 17, eggsteps: egg, name: name, species: species, exp: 1049775, happiness: 230,
    totalhp: 274, hp: 270, attack: 295, defense: 261, speed: 143, spatk: 144, spdef: 191, status: 2, item: 790, iv: [0, 3, 17, 10, 12, 13], ev: [91, 100, 56, 52, 63, 51],
    moves: moves.map { |m| PBMove.new(m) } + [PBMove.new(0)], personalID: pid }.each { |k, v| p.instance_variable_set("@#{k}", v) }
  p
end
Fx = Struct.new(:effects)
class Battler
  attr_reader :pokemon, :stages, :type1, :type2
  attr_accessor :hp, :form
  def initialize(p); @pokemon = p; @stages = [0, 2, -1, 0, 0, 0, 0, 1]; @type1 = 15; @type2 = 1; @hp = 200; @form = 1; end
  def statusCount; 1; end
  %i[species status ability item moves totalhp attack defense speed spatk spdef].each { |m| define_method(m) { @pokemon.__send__(m) } }
end
class PokeBattle_Battle
  attr_reader :party1, :party2, :battlers
  def initialize(a, b)
    @party1 = a; @party2 = b; @battlers = [Battler.new(a[0]), Battler.new(b[0]), nil, nil]
    @field = Fx.new({ 6 => 0 }); @sides = [Fx.new({ 1 => 3, 2 => 0, 3 => 0, 4 => false, 5 => 0 }), Fx.new({ 1 => 0, 2 => 0, 3 => 2, 4 => true, 5 => 0 })]
  end
  def pbWeather; 2; end
  def pbStartBattle(lose = false); yield; :won; end
end
module Graphics; def self.update; :drawn; end; end

load script
# The game puts its own version around update, as its transitions do
class << Graphics; alias_method :update_game, :update; def update; update_game; end; end
$clock = 1000.0
module Process; class << self; def clock_gettime(*) = $clock; end; end
out = File.join(File.dirname(File.expand_path(script)), "nuzlocke-link.json")
frame = lambda { |name| 3.times { $clock += 1; raise "update must keep its answer" unless Graphics.update == :drawn }; FileUtils.cp(out, File.join(dir, "nuzlocke-link-#{name}.json")) }
$scene = nil; $Trainer = nil; $PokemonStorage = nil
frame.("title")
$scene = Scene_Map.new
$Trainer = PokeBattle_Trainer.new
$Trainer.party = [make(2515062957, 747, "Cl\"eaver é".b), make(50, 1, "Egg", egg: 90), make(75, 727, "New", moves: [9999], map: 1)]
$PokemonStorage = PokemonStorage.new([PokemonBox.new([nil, make(100, 479, "Oven", form: 1, text: "Hekate Town")]), PokemonBox.new([])])
frame.("map")
fight = PokeBattle_Battle.new($Trainer.party, [make(3, 25, "Pika")])
answer = fight.pbStartBattle(true) { frame.("battle") }
raise "the battle must keep its answer" unless answer == :won
begin; fight.pbStartBattle { raise ArgumentError }; rescue ArgumentError; end
frame.("after")
map = Game_Map.new; map.me = map
class Tone; def _dump(_) = "1234"; end
File.binwrite(File.join(dir, "Game.rxdata"), [$Trainer, 8610104, 2**40, 1.5, { "a" => :b, 3 => [true, false, nil, -200, 70000] }, map, Tone.new, $PokemonStorage].map { |o| Marshal.dump(o) }.join)
