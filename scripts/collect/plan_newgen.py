# New Generations: FireRed's order, with the places its author closed or moved
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kanto.py')).read())
def _add(sid,*z):next(p for p in PLAN if p['id']==sid)['seeds']+=list(z)
FIRST['TANOBY_KEY']=3
_add('surge',('MAP_VERMILION_CITY',30,32))
# Silph Co.: the stairs of the first floor are shut, the lift opens every floor
_add('sabrina',*[(f'MAP_SILPH_CO_{n}F',x,4) for n,x in((2,22),(3,22),(4,22),(5,22),(6,20),(7,23),(8,22),(9,24),(10,13),(11,13))])
# Pallet Town's shore is walled off: Cinnabar is reached through the Seafoam Islands
_add('blaine',('MAP_ROUTE20',45,8),('MAP_CINNABAR_ISLAND',12,13))
_add('erika',('MAP_CELADON_CITY_GAME_CORNER_PRIZE_ROOM',4,6))
# behind the switches of the Mansion, the lift key's floor, and the ice and hidden floors the walk cannot cross
_add('erika',('MAP_ROCKET_HIDEOUT_B4F',20,7),('MAP_ROCKET_HIDEOUT_B4F',6,24),('MAP_ROCKET_HIDEOUT_B4F',22,7),('MAP_ROCKET_HIDEOUT_B4F',16,7))
_add('blaine',*[(f'MAP_POKEMON_MANSION_{f}',x,y) for f,x,y in(('1F',29,33),('1F',27,16),('2F',35,18),('3F',36,14),('B1F',6,22),('B1F',23,5),('B1F',2,28),('B1F',5,8),('B1F',35,6))])
_add('blaine',('MAP_SEAFOAM_ISLANDS_B4F',7,2))
_add('postgame',('MAP_FOUR_ISLAND_ICEFALL_CAVE_1F',12,17),('MAP_FOUR_ISLAND_ICEFALL_CAVE_B1F',10,15),('MAP_FOUR_ISLAND_ICEFALL_CAVE_B1F',21,8),('MAP_THREE_ISLAND_DUNSPARCE_TUNNEL',21,4))
