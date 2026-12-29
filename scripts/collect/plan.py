# Hoenn plan (Emerald story). blocked: region sections or map names that story events keep shut until the split starts.
SEQ=['roxanne','brawly','wattson','flannery','norman','winona','tateliza','juan','league','postgame']
OPEN={'brawly':['RUSTURF_TUNNEL','DEWFORD_TOWN','GRANITE_CAVE','ROUTE_106','ROUTE_107'],
'wattson':['ROUTE_108','ROUTE_109','SLATEPORT_CITY','ROUTE_110','MAUVILLE_CITY','ROUTE_117','VERDANTURF_TOWN','ROUTE_118','ROUTE_111','TRICK_HOUSE'],
'flannery':['ROUTE_112','FIERY_PATH','ROUTE_113','FALLARBOR_TOWN','ROUTE_114','METEOR_FALLS','ROUTE_115','MT_CHIMNEY','JAGGED_PASS','LAVARIDGE_TOWN','DESERT_UNDERPASS'],
'norman':['MIRAGE_TOWER'],
'winona':['ROUTE_105','ABANDONED_SHIP','NEW_MAUVILLE','ROUTE_119','WEATHER_INSTITUTE','FORTREE_CITY','ROUTE_120','SCORCHED_SLAB','ROUTE_121','SAFARI_ZONE','SAFARI_ZONE_AREA5','LILYCOVE_CITY','ROUTE_122','MT_PYRE','ROUTE_123','ROUTE_134','ROUTE_133','ROUTE_132','PACIFIDLOG_TOWN','ROUTE_131','ROUTE_130','SEALED_CHAMBER'],
'tateliza':['MAGMA_HIDEOUT','AQUA_HIDEOUT','ROUTE_124','MOSSDEEP_CITY','ROUTE_125','SHOAL_CAVE','ROUTE_126','ROUTE_127','ROUTE_128','ROUTE_129','EVER_GRANDE_CITY','SOOTOPOLIS_CITY'],
'juan':['ISLAND_CAVE','ANCIENT_TOMB','DESERT_RUINS','UNDERWATER_124','UNDERWATER_126','UNDERWATER_127','UNDERWATER_128','UNDERWATER_129','UNDERWATER_105','UNDERWATER_125','UNDERWATER_SOOTOPOLIS','UNDERWATER_SEAFLOOR_CAVERN','UNDERWATER_SEALED_CHAMBER','UNDERWATER_MARINE_CAVE','SEAFLOOR_CAVERN','CAVE_OF_ORIGIN','SKY_PILLAR'],
'league':['VICTORY_ROAD','VICTORY_ROAD2'],
'postgame':['BATTLE_FRONTIER','SOUTHERN_ISLAND','ARTISAN_CAVE','ALTERING_CAVE','TERRA_CAVE','MARINE_CAVE','FARAWAY_ISLAND','BIRTH_ISLAND','NAVEL_ROCK','NAVEL_ROCK2','DYNAMIC','SS_TIDAL']}
FIRST={}
for s,l in OPEN.items():
    for x in l:FIRST[x]=SEQ.index(s)
MAPFIRST={'SafariZone_Northeast':9,'SafariZone_Southeast':9,'MeteorFalls_StevensCave':9,'Route104_Prototype':99,'LilycoveCity_Harbor':9,'SlateportCity_BattleTentLobby':2}
def allowed_upto(sid):
    i=SEQ.index(sid)
    def f(m):
        M=MAPS[m]['j'];n=M['name']
        if n in MAPFIRST:return MAPFIRST[n]<=i
        s=M['region_map_section'].replace('MAPSEC_','')
        return FIRST.get(s,0)<=i
    return f
import functools
# tiles that a story event keeps closed: (map name, test, split it opens)
DESERT={v for k,v in MB.items() if k in('MB_SAND','MB_DEEP_SAND')}
def closed_upto(sid):
    i=SEQ.index(sid)
    def f(m,x,y):
        M=MAPS[m];n=M['j']['name']
        if n=='Route111' and i<SEQ.index('norman'):return M['beh'][y*M['w']+x] in DESERT
        if n=='Route103' and False:return True
        return False
    return f
def door(name):
    return None
PLAN=[dict(id='roxanne',ab=[],seeds=[('MAP_LITTLEROOT_TOWN',10,12)]),dict(id='brawly',ab=['cut'],seeds=[('MAP_DEWFORD_TOWN',12,9)]),dict(id='wattson',ab=['flash'],seeds=[('MAP_SLATEPORT_CITY',19,20)]),
dict(id='flannery',ab=['smash','mach','acro'],seeds=[('MAP_MT_CHIMNEY',23,42),('MAP_JAGGED_PASS',14,37)]),dict(id='norman',ab=['strength'],seeds=[]),dict(id='winona',ab=['surf'],seeds=[]),dict(id='tateliza',ab=['fly'],seeds=[('MAP_MAGMA_HIDEOUT_1F',10,33),('MAP_AQUA_HIDEOUT_1F',13,26)]),dict(id='juan',ab=['dive'],seeds=[('MAP_SKY_PILLAR_ENTRANCE',6,15)]),dict(id='league',ab=['waterfall'],seeds=[]),dict(id='postgame',ab=[],seeds=[('MAP_BATTLE_FRONTIER_OUTSIDE_WEST',19,67),('MAP_SOUTHERN_ISLAND_EXTERIOR',13,22)])]
