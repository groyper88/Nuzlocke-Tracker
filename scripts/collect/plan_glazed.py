# Pokemon Glazed 9.1: Tunod, then Johto, then Rankor. Sections open with the story; the map walk decides the rest.
SEQ='sparky terry flo lief irene ernest nicole tyson tunod-league falkner morty simon bugsy silver jasmine brian clair johto-league thor ricky sora makunouchi soul postgame'.split()
OPEN={'sparky':'GLENWOOD_TOWN FOREST_PASS CHOCCO_TOWN MILKSHAKE_SWAMP GREEN_SWAMP OCEANVIEW_CITY OCEANVIEW_PARK SECTION_88 SPRINGSIDE_PATH LOXSLY_CHANNEL',
'terry':'SERENITY_ISLE TURQUOISE_BAY FORLORN_CAPE HAUNTED_ISLE HAUNTED_ROCK HAUNTED_SEAWAY',
'flo':'SEASPRAY_TOWN SEASPRAY_DAM SEASPRAY_BAY NEW_PORT_RITCHEY GEMINITE_VILLAGE MT_STRATUS NITCHSIDE_COVE',
'lief':'GEMINITE_RIVER STORMY_CITY TRAINER_ISLE','irene':'SUNSHINE_SKYWAY NORTHCOAST_TOWN ICEBOUND_CHASM NORTHCOAST_PEAK SECTION_66 SECTION_52',
'ernest':'MYSTERY_ISLAND BLIZZARD_SLOPES SECTION_56 CAPE_AZURE TND_SAFARI_ZONE OVERSEAS_BRIDGE SOUTHERLY_CITY ESPO_CLEARING ESPO_FOREST LETTUCELAKE_PARK TEMPORAL_TOWER SOHEALS_STRAIT TEMPORAL_SEA VERDANTURF_TOWN SECTION_53',
'nicole':'PALMTREE_RESORT PALMTREE_PARK SUNSHORE_BEACH SPATIAL_SEA SPACIAL_RUINS',
'tyson':'MT_STRATUS_PEAK FUSION_LABS DREAMSPACE DARKWOOD_GROTTO DARKWOOD_TOWN WISH_ISLAND LUSTROUS_CAVE ADAMANT_CAVE GRISEOUS_CAVE CAVE_OF_REGI SECTION_50 SECTION_51',
'tunod-league':'WATERFALL_GORGE PATH_OF_VICTORY TUNOD_LEAGUE SECTION_54 SECTION_69 ANCIENT_TOMB',
'falkner':'CHERRYGROVE_CITY NEW_BARK_TOWN ROUTE_30 ROUTE_31 ROUTE_46 VIOLET_CITY SPROUT_TOWER ROUTE_32 SECTION_77 SECTION_136 JOHTO_GATEHOUSE MT_FURNACE',
'morty':'ROUTE_36 ROUTE_37 SECTION_94 SECTION_85','simon':'ROUTE_38 ROUTE_39 OLIVINE_CITY NATIONAL_PARK ROUTE_35 GOLDENROD_CITY ROUTE_34 SECTION_127 RKING_HERE_BUT_NOW_WE_HAVE_AN_INFLUX_OF',
'bugsy':'SECTION_128 SLOWPOKE_WELL ROUTE_33 SECTION_175','silver':'CIANVINE_BRIDGE CIANWOOD_CITY SECTION_158 SECTION_157 ROUTE_47 ROUTE_40 SECTION_143 JHT_SAFARI_ZONE',
'jasmine':'SECTION_150 ROUTE_48 SECTION_144 SECTION_133 ROUTE_49','clair':'ROUTE_42 BLACKWHITE_RUINS MT_MORTAR MAHOGANY_TOWN ROCKET_HIDEOUT BELL_TOWER SECTION_155 ROUTE_43 LAKE_OF_RAGE ROUTE_44 NEW_ISLAND ICE_PATH SECTION_145 ROUTE_45 UNDERGROUND SECTION_131 SECTION_134',
'johto-league':'ROUTE_27 SECTION_146','thor':'REEFEN_ISLE RANKOR_PORT RANKOR_FERRY OLCAN_ISLE MT_TRITORCH SECTION_163 SECTION_169','ricky':'MT_DYNO KOLO_ISLE','sora':'ALPHA_ISLE SECTION_199','makunouchi':'MT_FROZON PEAKS_OF_ALPHA REIGN_ISLE',
'postgame':'MT_SILVER WHIRL_ISLAN TRAINER_HILL SEALED_CHAMBER SECTION_87 SECRET_BASE OLDALE_TOWN'}
FIRST={x:SEQ.index(s) for s,l in OPEN.items() for x in l.split()}
MAPFIRST={'TrainerIsle_20_0':23,**{f'VictoryRoad_24_{n}':8 for n in(43,44,45)},**{f'VictoryRoad_24_{n}':17 for n in(92,93,94,95)},'ReignIsle_29_10':22,'ReignIsle_29_11':22,'ReignIsle_29_12 WhirlIslan_26_69 WhirlIslan_26_70':22}
UNK=set()
def allowed_upto(sid):
    i=SEQ.index(sid)
    def f(m):
        M=MAPS[m]['j'];n=M['name']
        if n in MAPFIRST:return MAPFIRST[n]<=i
        s=M['region_map_section'].replace('MAPSEC_','')
        if s not in FIRST:UNK.add(s)
        return FIRST.get(s,23)<=i
    return f
def closed_upto(sid):return lambda m,x,y:False
def P(s,ab,*z):return dict(id=s,ab=ab,seeds=[('MAP_'+a.upper(),x,y) for a,x,y in z])
def spot(name):
    """a walkable tile to start from: below the first door, else in the largest open stretch"""
    m=next(k for k,v in MAPS.items() if v['j']['name']==name);M=MAPS[m];w,h=M['w'],M['h'];ok=lambda x,y:0<=x<w and 0<=y<h and not M['col'][y*w+x] and M['beh'][y*w+x] not in SURF
    for z in M['j'].get('warp_events')or[]:
        for a,b in((0,1),(0,-1),(1,0),(-1,0)):
            if ok(z['x']+a,z['y']+b):return(m,z['x']+a,z['y']+b)
    best=[];seen=set()
    for y in range(h):
        for x in range(w):
            if (x,y) in seen or not ok(x,y):continue
            q=[(x,y)];seen.add((x,y))
            for a,b in q:
                for c,d in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                    if ok(c,d) and (c,d) not in seen:seen.add((c,d));q.append((c,d))
            if len(q)>len(best):best=q
    return(m,*(best[len(best)//2] if best else (0,0)))
# where the story takes the player by ship, plane, lift or teleport
START={'sparky':'OceanviewCity_0_3 OceanviewPark_0_19','terry':'SerenityIsle_0_4 TurquoiseBay_0_22 ForlornCape_0_21 HauntedIsle_0_28 SerenityIsle_32_2 SerenityIsle_32_0','flo':'SeasprayTown_0_2 GeminiteVillage_0_13 NewPortRitchey_0_32 SeasprayDam_0_37',
'lief':'GeminiteRiver_0_20 StormyCity_0_12 TrainerIsle_0_30 StormyCity_4_7','irene':'SunshineSkyway_24_13 NorthcoastTown_0_0 NorthcoastTown_8_7 NorthcoastPeak_8_3 NorthcoastPeak_24_74','ernest':'CapeAzure_0_5 SoutherlyCity_0_1 TemporalTower_0_24 MysteryIsland_11_13','nicole':'PalmtreeResort_0_6','tyson':'FusionLabs_24_24 FusionLabs_24_25 FusionLabs_24_37 FusionLabs_24_39 Dreamspace_24_38 Dreamspace_13_1 Dreamspace_13_2 DarkwoodTown_0_7 WishIsland_26_58 CaveOfRegi_24_23 CaveOfRegi_24_53 MtStratusPeak_24_49',
'tunod-league':'PathOfVictory_0_34 TunodLeague_0_8','falkner':'NewBarkTown_0_44 CherrygroveCity_0_45 VioletCity_0_46 Route32_33_3 SproutTower_33_2 SproutTower_33_4 MtFurnace_24_62 OceanviewCity_24_63','morty':'Section94_0_56','simon':'OlivineCity_26_14 GoldenrodCity_26_23 NationalPark_25_14 NationalPark_25_24','bugsy':'Section128_26_28','silver':'CianwoodCity_26_20 Section143_26_30 Section158_24_88 Section158_24_89 Section158_24_83 '+' '.join(f'JhtSafariZone_25_{n}' for n in range(49,60)),'jasmine':'Section144_26_31 Section133_24_86','clair':'MahoganyTown_26_9 Section145_26_32 RocketHideout_24_78 BlackwhiteRuins_24_60 BlackwhiteRuins_24_59 NewIsland_26_56 NewIsland_25_26 Underground_25_9','johto-league':'Section146_26_40',
'thor':'ReefenIsle_26_47 OlcanIsle_26_74 Section163_26_52 MtTritorch_24_99 RankorFerry_25_27 ReefenIsle_29_0 ReefenIsle_29_1','ricky':'KoloIsle_26_51 MtDyno_24_101','sora':'AlphaIsle_26_50 Section199_26_68','makunouchi':'ReignIsle_26_83 MtFrozon_24_103','soul':'ReignIsle_29_12 WhirlIslan_26_69 WhirlIslan_26_70','postgame':'TrainerIsle_20_0 MtSilver_24_96 MtSilver_24_98'}
_N={v['j']['name'] for v in MAPS.values()};print('no such map',[x for l in START.values() for x in l.split() if x not in _N])
PLAN=[P('sparky',[],('GlenwoodTown_0_9',12,12)),P('terry',['cut']),P('flo',[]),P('lief',['smash']),P('irene',['strength']),P('ernest',['surf']),P('nicole',['fly']),P('tyson',['dive','flash']),P('tunod-league',['waterfall'])]+[P(s,[]) for s in SEQ[9:]]
for p in PLAN:p['seeds']+=[spot(x) for x in START.get(p['id'],'').split() if x in _N]
