SEQ=['brock','misty','surge','erika','koga','sabrina','blaine','giovanni','league','postgame']
OPEN={'misty':'ROUTE_3 MT_MOON ROUTE_4 ROUTE_4_POKECENTER CERULEAN_CITY ROUTE_24 ROUTE_25',
'surge':'ROUTE_5 ROUTE_6 VERMILION_CITY S_S_ANNE ROUTE_11 DIGLETTS_CAVE UNDERGROUND_PATH UNDERGROUND_PATH_2',
'erika':'ROUTE_9 ROUTE_10 ROUTE_10_POKECENTER ROCK_TUNNEL LAVENDER_TOWN ROUTE_8 ROUTE_7 CELADON_CITY ROCKET_HIDEOUT POKEMON_TOWER SAFFRON_CITY ROUTE_16',
'koga':'ROUTE_12 ROUTE_13 ROUTE_14 ROUTE_15 ROUTE_17 ROUTE_18 FUCHSIA_CITY KANTO_SAFARI_ZONE',
'sabrina':'SILPH_CO POWER_PLANT ROUTE_19','blaine':'ROUTE_20 SEAFOAM_ISLANDS CINNABAR_ISLAND POKEMON_MANSION ROUTE_21',
'giovanni':'ONE_ISLAND KINDLE_ROAD MT_EMBER TREASURE_BEACH EMBER_SPA TWO_ISLAND CAPE_BRINK THREE_ISLAND BOND_BRIDGE BERRY_FOREST THREE_ISLE_PORT THREE_ISLE_PATH',
'league':'ROUTE_23 KANTO_VICTORY_ROAD INDIGO_PLATEAU',
'postgame':'CERULEAN_CAVE'}
EARLY={'koga':'erika','blaine':'sabrina'}
FIRST={x:SEQ.index(s) for s,l in OPEN.items() for x in l.split()}
KN=set('PALLET_TOWN ROUTE_1 VIRIDIAN_CITY ROUTE_2 ROUTE_22 VIRIDIAN_FOREST PEWTER_CITY'.split())
MAPFIRST={'ViridianCity_Gym':7,'SaffronCity_Gym':5,'OneIsland_KindleRoad':7}
def allowed_upto(sid):
    i=SEQ.index(sid)
    def f(m):
        M=MAPS[m]['j'];n=M['name']
        if n in MAPFIRST:return MAPFIRST[n]<=i
        s=M['region_map_section'].replace('MAPSEC_','')
        return FIRST.get(s,0 if s in KN else 9)<=i
    return f
def closed_upto(sid):return lambda m,x,y:False
def P(i,ab,*z):return dict(id=SEQ[i],ab=ab,seeds=list(z))
PLAN=[P(0,[],('MAP_PALLET_TOWN',6,9)),P(1,[],('MAP_CERULEAN_CITY',22,21)),P(2,['cut'],('MAP_VERMILION_CITY',15,8),('MAP_SSANNE_1F_CORRIDOR',10,9)),P(3,['flash','bike'],('MAP_CELADON_CITY',48,13),('MAP_ROCKET_HIDEOUT_B1F',12,5),('MAP_SAFFRON_CITY',24,39)),P(4,['strength','flute'],('MAP_SAFARI_ZONE_CENTER',26,29)),P(5,['surf'],('MAP_SILPH_CO_1F',8,19)),P(6,['fly']),P(7,['smash'],('MAP_ONE_ISLAND',14,6),('MAP_TWO_ISLAND',10,8),('MAP_THREE_ISLAND',14,28)),P(8,[]),P(9,['waterfall'],('MAP_FOUR_ISLAND',18,21),('MAP_FIVE_ISLAND',18,7),('MAP_SIX_ISLAND',11,12),('MAP_SEVEN_ISLAND',12,4),('MAP_CERULEAN_CAVE_1F',2,20))]
