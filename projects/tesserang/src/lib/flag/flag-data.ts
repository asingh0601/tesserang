/*
 * Flag artwork of tng-flag: simplified original drawings of national and territory flags, written as a compact text
 * table and compiled to SVG shapes on first use. They are meant for 12 to 48 px: the fields, stripes and main emblems
 * are right, fine detail (coats of arms, small stars) is reduced to a simple shape. No third-party artwork is included.
 *
 * Line format:   ISO2 | base | overlay ; overlay ; ...
 *   base      h:RRGGBB*weight,RRGGBB,...   horizontal stripes (weight defaults to 1)
 *             v:...                         vertical stripes
 *             s:RRGGBB                      one colour
 *   overlays  all positions are percent of the flag width (x) and height (y); sizes marked "r" are percent of the height
 *             D col x y r            disc
 *             E col x y rx ry        ellipse (rx percent of width, ry percent of height)
 *             S col x y r [rot]      five point star (rot in degrees, 0 points up)
 *             R col x y w h          rectangle
 *             P col x,y x,y ...      polygon
 *             X col t                saltire, t is the thickness (percent of height)
 *             N col x t              Nordic cross, vertical bar at x
 *             K col t                centred cross
 *             Y fg bg x y r dx       crescent opening to the right (a disc with a smaller bg disc moved right by dx)
 *             J x y w h              Union Jack in the box
 * Colours are six hex digits, or `wh` (white) and `bk` (black).
 */
const TABLE = `
AC|s:012169|J 0 0 50 50;D wh 75 55 8
AD|v:10069F,FCD116,CE1126|D C7A04C 50 50 9
AE|h:00732F,wh,bk|R CE1126 0 0 25 100
AF|v:bk,CE1126,009543|D wh 50 50 9
AG|s:CE1126|P bk 0,0 100,0 50,100;P 0072C6 22,45 78,45 65,70 35,70;P wh 35,70 65,70 50,100;D FCD116 50 18 12
AI|s:012169|J 0 0 50 50;D 4AA3A2 76 55 10
AL|s:E41E20|D bk 50 50 16
AM|h:D90012,0033A0,F2A800|
AO|h:CC092F,bk|D FFCB00 50 50 9
AR|h:74ACDF,wh,74ACDF|D F6B40E 50 50 5
AS|s:002B7F|P BD1021 100,8 100,92 8,50;P wh 100,16 100,84 20,50
AT|h:ED2939,wh,ED2939|
AU|s:012169|J 0 0 50 50;S wh 25 75 9;S wh 75 20 4;S wh 62 50 4;S wh 88 45 4;S wh 75 80 4;S wh 82 60 2
AW|s:418FDE|R FBE82C 0 62 100 6;R FBE82C 0 74 100 6;S EF3340 16 18 11
AZ|h:00B5E2,EF3340,509E2F|Y wh EF3340 48 50 12 3;S wh 60 50 4 90
BA|s:002395|P FECB00 28,0 100,0 100,100;S wh 32 10 4;S wh 44 24 4;S wh 56 38 4;S wh 68 52 4;S wh 80 66 4
BB|v:00267F,FFC726,00267F|R bk 48 15 4 70
BD|s:006A4E|D F42A41 45 50 20
BE|v:bk,FAE042,ED2939|
BF|h:EF2B2D,009E49|S FCD116 50 50 15
BG|h:wh,00966E,D62612|
BH|s:CE1126|P wh 0,0 22,0 30,10 22,20 30,30 22,40 30,50 22,60 30,70 22,80 30,90 22,100 0,100
BI|s:CE1126|P 1EB53A 0,0 50,50 0,100;P 1EB53A 100,0 100,100 50,50;X wh 12;D wh 50 50 18;S CE1126 50 50 8
BJ|s:E8112D|R 008751 0 0 40 100;R FCD116 40 0 60 50
BL|v:0055A4,wh,EF4135|
BM|s:CE1126|J 0 0 50 50;D 009543 76 55 10
BN|s:F7E017|P wh 0,23 0,45 100,77 100,55;P bk 0,45 0,67 100,100 100,77;D CF1126 50 50 14
BO|h:D52B1E,F9E300,007934|
BQ|h:AE1C28,wh,21468B|
BR|s:009C3B|P FFDF00 50,10 92,50 50,90 8,50;D 002776 50 50 22
BS|h:00778B,FFC72C,00778B|P bk 0,0 43,50 0,100
BT|s:FF8000|P FFD520 0,0 100,0 0,100;D wh 50 50 16
BW|s:75AADB|R wh 0 36 100 28;R bk 0 41 100 18
BY|h:C8313E*2,4AA657|R wh 0 0 9 100
BZ|s:003F87|R CE1126 0 0 100 11;R CE1126 0 89 100 11;D wh 50 50 28;D 3D8E33 50 50 22
CA|v:D52B1E,wh*2,D52B1E|P D52B1E 50,18 56,36 66,32 62,52 72,55 54,62 54,80 46,80 46,62 28,55 38,52 34,32 44,36
CC|s:008000|D FFE000 22 28 12;S FFE000 78 70 5
CD|s:00A1DE|P F7D618 0,70 0,100 30,100 100,30 100,0 70,0;P CE1021 0,80 0,100 20,100 100,20 100,0 80,0;S F7D618 12 15 12
CF|h:003082,wh,289728,FFCE00|R D21034 42 0 16 100;S FFCE00 12 12 10
CG|s:FBDE4A|P 009543 0,0 70,0 0,100;P DC241F 100,0 100,100 30,100
CH|s:FF0000|R wh 44 20 12 60;R wh 27.5 42.1 45 15.8
CI|v:F77F00,wh,009E60|
CK|s:012169|J 0 0 50 50;D wh 72 62 10
CL|h:wh,D52B1E|R 0039A6 0 0 33 50;S wh 16 25 10
CM|v:007A5E,CE1126,FCD116|S FCD116 50 50 12
CN|s:EE1C25|S FFDE00 17 25 14;S FFDE00 33 10 4;S FFDE00 40 20 4;S FFDE00 40 33 4;S FFDE00 33 43 4
CO|h:FCD116*2,003893,CE1126|
CR|h:002B7F,wh,CE1126*2,wh,002B7F|
CU|h:002A8F,wh,002A8F,wh,002A8F|P CF142B 0,0 50,50 0,100;S wh 17 50 11
CV|h:003893*6,wh,CF2027,wh,003893*3|D F7D116 40 50 3
CW|s:002B7F|R F9E814 0 62 100 12;S wh 15 22 8;S wh 28 38 6
CX|s:0021AD|P 1C8A42 0,0 100,0 0,100;D FFC639 66 66 7
CY|s:wh|E D57800 50 45 28 10
CZ|h:wh,D7141A|P 11457E 0,0 50,50 0,100
DE|h:bk,DD0000,FFCE00|
DJ|h:6AB2E7,12AD2B|P wh 0,0 43,50 0,100;S D7141A 14 50 10
DK|s:C8102E|N wh 37 12
DM|s:006B3F|K FCD116 14;K wh 9;D CE1126 50 50 20
DO|s:wh|R 002D62 0 0 43 40;R CE1126 57 0 43 40;R CE1126 0 60 43 40;R 002D62 57 60 43 40
DZ|v:006233,wh|Y D21034 wh 50 50 18 5;S D21034 58 50 7 90
EC|h:FFDD00*2,034EA2,ED1C24|
EE|h:0072CE,bk,wh|
EG|h:CE1126,wh,bk|D C09300 50 50 6
EH|h:bk,wh,007A3D|P CE1126 0,0 30,50 0,100;Y CE1126 wh 58 50 8 2.5;S CE1126 63 50 3 90
ER|h:12AD2B,4189DD|P EA0437 0,0 100,50 0,100
ES|h:AA151B,F1BF00*2,AA151B|
ET|h:078930,FCDD09,DA121A|D 0F47AF 50 50 20;S FCDD09 50 50 14
FI|s:wh|N 003580 36 20
FJ|s:68BFE5|J 0 0 50 50;R CE1126 62 22 22 22;R wh 62 44 22 22
FK|s:012169|J 0 0 50 50;D 4AA3A2 76 55 10
FM|s:75B2DD|S wh 50 22 6;S wh 50 78 6;S wh 22 50 6;S wh 78 50 6
FO|s:wh|N 0063BF 36 22;N ED2939 36 12
FR|v:0055A4,wh,EF4135|
GA|h:009E60,FCD116,3A75C4|
GB|s:012169|J 0 0 100 100
GD|s:CE1126|P FCD116 12,12 88,12 50,50;P FCD116 12,88 88,88 50,50;P 007A5E 12,12 12,88 50,50;P 007A5E 88,12 88,88 50,50;D CE1126 50 50 8;S FCD116 50 50 5
GE|s:wh|K FF0000 14;R FF0000 20 18 8 8;R FF0000 72 18 8 8;R FF0000 20 70 8 8;R FF0000 72 70 8 8
GF|v:0055A4,wh,EF4135|
GG|s:wh|K E8112D 20;K F9DD16 8
GH|h:CE1126,FCD116,006B3F|S bk 50 50 14
GI|h:wh*2,DA000C|R DA000C 42 30 16 26
GL|h:wh,D00C33|D D00C33 38 50 18
GM|h:CE1126*6,wh,0C1C8C*4,wh,3A7728*6|
GN|v:CE1126,FCD116,009460|
GP|v:0055A4,wh,EF4135|
GQ|h:3E9A00,wh,E32118|P 0073CE 0,0 30,50 0,100
GR|h:0D5EAF,wh,0D5EAF,wh,0D5EAF,wh,0D5EAF,wh,0D5EAF|R 0D5EAF 0 0 40.7 55.6;R wh 16 0 8 55.6;R wh 0 22 40.7 11
GT|v:4997D0,wh,4997D0|D 8CAF5E 50 50 8
GU|s:C62939|R 00297B 5 6 90 88;E D9AB62 50 50 10 14
GW|h:FCD116,009E49|R CE1126 0 0 33 100;S bk 16 50 12
GY|s:009E49|P wh 0,0 100,50 0,100;P FCD116 0,5 93,50 0,95;P bk 0,0 50,50 0,100;P CE1126 0,8 40,50 0,92
HK|s:DE2910|D wh 50 50 22
HN|h:0073CF,wh,0073CF|S 0073CF 50 50 4;S 0073CF 38 50 4;S 0073CF 62 50 4;S 0073CF 44 42 4;S 0073CF 56 58 4
HR|h:FF0000,wh,171796|R FF0000 43 36 14 28;R wh 46 36 4 28
HT|h:00209F,D21034|R wh 38 38 24 24
HU|h:CE2939,wh,477050|
ID|h:FF0000,wh|
IE|v:169B62,wh,FF883E|
IL|s:wh|R 0038B8 0 11 100 10;R 0038B8 0 79 100 10;P 0038B8 50,27 61,46 39,46;P 0038B8 39,54 61,54 50,73
IM|s:CF142B|D wh 50 50 18
IN|h:FF9933,wh,138808|D 000080 50 50 9;D wh 50 50 7;D 000080 50 50 1.5
IO|h:wh,0A3C8A,wh,0A3C8A,wh,0A3C8A,wh,0A3C8A,wh,0A3C8A|J 0 0 50 50
IQ|h:CE1126,wh,bk|R 007A3D 36 44 28 10
IR|h:239F40,wh,DA0000|D DA0000 50 50 6
IS|s:02529C|N wh 36 22;N DC1E35 36 11
IT|v:009246,wh,CE2B37|
JE|s:wh|X DF112D 14
JM|s:bk|P 009B3A 0,0 100,0 50,50;P 009B3A 0,100 100,100 50,50;X FED100 14
JO|h:bk,wh,007A3D|P CE1126 0,0 50,50 0,100;S wh 15 50 6
JP|s:wh|D BC002D 50 50 30
KE|h:bk*6,wh,BB0000*6,wh,006600*6|E BB0000 50 50 8 30
KG|s:E8112D|D FFEF00 50 50 22;D E8112D 50 50 14
KH|h:032EA1,E00025*2,032EA1|R wh 36 38 28 24
KI|h:CE1126*3,wh,003F87,wh,003F87,wh,003F87|D FCD116 50 42 16
KM|h:FFC61E,wh,CE1126,3A75C4|P 3D8E33 0,0 50,50 0,100
KN|s:009E49|P CE1126 100,0 100,100 0,100;P FCD116 0,100 0,82 82,0 100,0 100,18 18,100;P bk 0,100 0,90 90,0 100,0 100,10 10,100;S wh 35 65 6;S wh 65 35 6
KP|h:024FA2*3,wh,ED1C27*12,wh,024FA2*3|D wh 36 50 14;S ED1C27 36 50 11
KR|s:wh|D CD2E3A 50 50 16;D 0047A0 50 56 8;R bk 12 14 9 3;R bk 12 20 9 3;R bk 79 14 9 3;R bk 79 20 9 3;R bk 12 77 9 3;R bk 12 83 9 3;R bk 79 77 9 3;R bk 79 83 9 3
KW|h:007A3D,wh,CE1126|P bk 0,0 25,33 25,67 0,100
KY|s:012169|J 0 0 50 50;D wh 76 55 10
KZ|s:00AFCA|D FFC61E 50 45 12;R FFC61E 20 80 60 3
LA|h:CE1126,002868*2,CE1126|D wh 50 50 16
LB|h:ED1C24,wh*2,ED1C24|P 00A651 50,28 60,64 40,64
LC|s:66CCFF|P bk 50,22 78,78 22,78;P wh 50,34 68,78 32,78;P FCD116 22,78 78,78 66,66 34,66
LI|h:002B7F,CE1126|D FFD83D 25 25 7
LK|s:FFBE29|R 8D2029 22 6 74 88;R 00534E 4 8 8 84;R EB7400 12 8 8 84
LR|h:BF0A30,wh,BF0A30,wh,BF0A30,wh,BF0A30,wh,BF0A30,wh,BF0A30|R 002868 0 0 22 45.5;S wh 11 22 14
LS|h:00209F*3,wh*4,009543*3|P bk 46,40 54,40 58,60 42,60
LT|h:FDB913,006A44,C1272D|
LU|h:EF3340,wh,00A3E0|
LV|h:9E3039*2,wh,9E3039*2|
LY|h:E70013,bk*2,239E46|Y wh bk 48 50 10 3;S wh 56 50 4 90
MA|s:C1272D|S 006233 50 50 18
MC|h:CE1126,wh|
MD|v:0046AE,FFD200,CC092F|D 8B5A2B 50 50 10
ME|s:D4AF37|R C40308 3 4 94 92;D D4AF37 50 50 14
MF|v:0055A4,wh,EF4135|
MG|h:FC3D32,007E3A|R wh 0 0 33 100
MH|s:003893|P FF8200 0,100 100,5 100,40;P wh 0,100 100,40 100,75;S wh 18 22 10
MK|s:D20000|P F8E92E 0,0 14,0 50,50;P F8E92E 100,0 86,0 50,50;P F8E92E 0,100 14,100 50,50;P F8E92E 100,100 86,100 50,50;P F8E92E 38,0 62,0 50,50;P F8E92E 38,100 62,100 50,50;P F8E92E 0,35 0,65 50,50;P F8E92E 100,35 100,65 50,50;D D20000 50 50 16;D F8E92E 50 50 13
ML|v:14B53A,FCD116,CE1126|
MM|h:FECB00,34B233,EA2839|S wh 50 52 30
MN|v:C4272F,015197,C4272F|R F9CF02 12 25 10 50
MO|s:00785E|D wh 50 55 14;S FFDE00 50 20 6
MP|s:0071BC|D wh 50 50 20;S 0071BC 50 50 12
MQ|v:0055A4,wh,EF4135|
MR|s:006233|R D01C1F 0 0 100 12;R D01C1F 0 88 100 12;D FFC400 50 52 14;D 006233 50 44 12;S FFC400 50 32 5
MS|s:012169|J 0 0 50 50;D 00A651 76 55 10
MT|v:wh,CF142B|
MU|h:EA2839,1A206D,FFD500,00A551|
MV|s:D21034|R 007E3A 22 22 56 56;Y wh 007E3A 50 50 14 4
MW|h:bk,CE1126,339E35|D CE1126 50 33 12
MX|v:006847,wh,CE1126|D 8B6B3D 50 50 8
MY|h:CC0001,wh,CC0001,wh,CC0001,wh,CC0001,wh,CC0001,wh,CC0001,wh,CC0001,wh|R 010066 0 0 50 50;Y FFCC00 010066 22 25 16 4;S FFCC00 34 25 8
MZ|h:007168*3,wh*0.5,bk*3,wh*0.5,FCE100*3|P CE1126 0,0 40,50 0,100;S FCE100 12 50 12
NA|s:003580|P 009543 100,0 100,100 0,100;P wh 0,100 0,82 82,0 100,0 100,18 18,100;P D21034 0,100 0,88 88,0 100,0 100,12 12,100;S FFC72C 17 22 12
NC|h:0035AD,ED4135,009543|D FAE600 38 50 20
NE|h:E05206,wh,0DB02B|D E05206 50 50 10
NF|v:00A550,wh,00A550|P 00A550 50,22 64,76 36,76
NG|v:008751,wh,008751|
NI|h:0067C6,wh,0067C6|P FFD700 50,38 58,60 42,60
NL|h:AE1C28,wh,21468B|
NO|s:BA0C2F|N wh 36 22;N 00205B 36 12
NP|s:003893|R DC143C 4 5 92 90;D wh 40 30 10;D wh 40 70 10
NR|s:002B7F|R FFC61E 0 46 100 8;S wh 22 74 12
NU|s:FEDD00|J 0 0 50 50;D 012169 25 25 9;S FEDD00 25 25 6
NZ|s:012169|J 0 0 50 50;S wh 75 20 6;S CC142B 75 20 4;S wh 62 45 6;S CC142B 62 45 4;S wh 88 40 6;S CC142B 88 40 4;S wh 75 78 6;S CC142B 75 78 4
OM|h:wh,DB161B,008000|R DB161B 0 0 28 100;D wh 14 14 6
PA|s:wh|R DA121A 50 0 50 50;R 072357 0 50 50 50;S 072357 25 25 14;S DA121A 75 75 14
PE|v:D91023,wh,D91023|
PF|h:CE1126,wh*2,CE1126|D F9C300 50 50 14;D 0A4DA2 50 56 8
PG|s:bk|P CE1126 0,0 100,0 100,100;D FCD116 70 30 10;S wh 25 72 5;S wh 12 55 4;S wh 38 55 4;S wh 25 88 4
PH|h:0038A8,CE1126|P wh 0,0 87,50 0,100;D FCD116 20 50 8
PK|s:01411C|R wh 0 0 25 100;Y wh 01411C 62 50 18 5;S wh 70 38 6 45
PL|h:wh,DC143C|
PM|s:1F3F7A|P wh 50,20 65,60 35,60;R FDBE11 28 66 44 8
PR|h:ED0000,wh,ED0000,wh,ED0000|P 0050F0 0,0 50,50 0,100;S wh 16 50 12
PS|h:bk,wh,009736|P E4312B 0,0 50,50 0,100
PT|v:046A38*2,DA291C*3|D FFE000 40 50 12;D DA291C 40 50 8;D wh 40 50 5
PW|s:4AADD6|D FFDE00 45 50 24
PY|h:D52B1E,wh,0038A8|D 5A8F29 50 50 6
QA|s:8A1538|P wh 0,0 26,0 36,5.5 26,11.1 36,16.7 26,22.2 36,27.8 26,33.3 36,38.9 26,44.4 36,50 26,55.6 36,61.1 26,66.7 36,72.2 26,77.8 36,83.3 26,88.9 36,94.4 26,100 0,100
RE|v:0055A4,wh,EF4135|
RO|v:002B7F,FCD116,CE1126|
RS|h:C6363C,0C4076,wh|R C6363C 14 30 14 36
RU|h:wh,0039A6,D52B1E|
RW|h:00A1DE*2,FAD201,20603D|D FAD201 80 20 10
SA|s:006C35|R wh 22 38 56 6;R wh 22 60 56 4
SB|s:0051BA|P 215B33 100,0 100,100 0,100;P FCD116 0,100 0,94 94,0 100,0 100,6 6,100;S wh 10 10 4;S wh 24 22 4
SC|s:003F87|P FCD856 0,100 33,0 66,0;P D62828 0,100 66,0 100,0 100,33;P wh 0,100 100,33 100,66;P 007A3D 0,100 100,66 100,100
SD|h:D21034,wh,bk|P 007229 0,0 40,50 0,100
SE|s:006AA7|N FECC00 36 18
SG|h:ED2939,wh|Y wh ED2939 22 25 14 4;S wh 32 25 4 90
SH|s:012169|J 0 0 50 50;D 4AA3A2 76 55 10
SI|h:wh,005DA4,ED1C24|P 005DA4 12,10 28,10 28,34 20,42 12,34
SJ|s:BA0C2F|N wh 36 22;N 00205B 36 12
SK|h:wh,0B4EA2,EE1C25|P EE1C25 12,15 38,15 38,50 25,65 12,50;R wh 22 22 4 26;R wh 16 32 16 4
SL|h:1EB53A,wh,0072C6|
SM|h:wh,5EB6E4|D C8A24B 50 50 8
SN|v:00853F,FDEF42,E31B23|S 00853F 50 50 12
SO|s:4189DD|S wh 50 50 20
SR|h:377E3F*2,wh*0.5,B40A2D*4,wh*0.5,377E3F*2|S ECC81D 50 50 16
SS|h:bk*5,wh,DA121A*5,wh,078930*5|P 0F47AF 0,0 43,50 0,100;S FCDD09 14 50 11
ST|h:12AD2B,FFCE00*2,12AD2B|P D21034 0,0 36,50 0,100;S bk 50 50 8;S bk 70 50 8
SV|h:0F47AF,wh,0F47AF|D 5C8F3F 50 50 7
SX|h:CE1126,012169|P wh 0,0 50,50 0,100;D F9C300 14 50 7
SY|h:CE1126,wh,bk|S 007A3D 35 50 8;S 007A3D 65 50 8
SZ|h:3E5EB9,FFD900*0.7,B10C0C*3,FFD900*0.7,3E5EB9|E bk 50 50 16 8
TC|s:012169|J 0 0 50 50;D FFC72C 76 55 10
TD|v:002664,FECB00,C60C30|
TG|h:006A4E,FFCE00,006A4E,FFCE00,006A4E|R D21034 0 0 38 60;S wh 19 30 14
TH|h:A51931,F4F5F8,2D2A4A*2,F4F5F8,A51931|
TJ|h:CC0000*2,wh*3,006600*2|D F8C300 50 50 6
TK|s:00247D|P FED100 20,70 80,30 80,45 28,78;S wh 70 70 5
TL|s:DC241F|P FFC726 0,0 55,50 0,100;P bk 0,0 36,50 0,100;S wh 14 50 10
TM|s:00843D|R D22630 8 0 14 100;D wh 40 25 6
TN|s:E70013|D wh 50 50 24;Y E70013 wh 50 50 17 5;S E70013 56 50 8 90
TO|s:C10000|R wh 0 0 35 50;R C10000 13 8 9 34;R C10000 4 21 27 8
TR|s:E30A17|Y wh E30A17 40 50 18 5;S wh 58 50 8 90
TT|s:CE1126|P wh 0,0 25,0 100,100 75,100;P bk 6,0 20,0 94,100 80,100
TV|s:009FCA|J 0 0 50 50;S FCD116 70 25 5;S FCD116 85 45 5;S FCD116 60 60 5;S FCD116 78 75 5
TW|s:FE0000|R 000095 0 0 50 50;D wh 25 25 11
TZ|s:1EB53A|P 00A3DD 100,0 100,100 0,100;P FCD116 0,100 0,80 80,0 100,0 100,20 20,100;P bk 0,100 0,88 88,0 100,0 100,12 12,100
UA|h:0057B7,FFD700|
UG|h:bk,FCDC04,D90000,bk,FCDC04,D90000|D wh 50 50 12
US|h:B22234,wh,B22234,wh,B22234,wh,B22234,wh,B22234,wh,B22234,wh,B22234|R 3C3B6E 0 0 40 53.85;S wh 8 12 4;S wh 20 12 4;S wh 32 12 4;S wh 14 27 4;S wh 26 27 4;S wh 8 42 4;S wh 20 42 4;S wh 32 42 4
UY|h:wh,0038A8,wh,0038A8,wh,0038A8,wh,0038A8,wh|R wh 0 0 33 44.4;D FCD116 16 22 10
UZ|h:0099B5*8,CE1126*0.5,wh*7,CE1126*0.5,1EB53A*8|Y wh 0099B5 18 14 8 2.5
VA|v:FFE000,wh|D C8A24B 75 50 9
VC|v:0072C6,FCD116*2,009E60|P 009E60 36,30 44,48 36,66 28,48;P 009E60 50,30 58,48 50,66 42,48;P 009E60 64,30 72,48 64,66 56,48
VE|h:FFCC00,00247D,CF142B|S wh 28 50 3;S wh 40 46 3;S wh 50 44 3;S wh 60 46 3;S wh 72 50 3
VG|s:012169|J 0 0 50 50;D 00A651 76 55 10
VI|s:wh|E D4AF37 50 50 16 20;R 0A4DA2 18 40 12 18;R CE1126 70 40 12 18
VN|s:DA251D|S FFFF00 50 50 24
VU|h:D21034,009543|P FDCE12 0,0 50,50 0,100;P bk 0,6 40,50 0,94
WF|s:CE1126|R 0055A4 0 0 12 40;R wh 12 0 12 40
WS|s:CE1126|R 002B7F 0 0 50 50;S wh 12 14 6;S wh 28 10 5;S wh 30 28 5;S wh 8 34 5;S wh 20 24 4
XK|s:244AA5|E D0A650 50 55 18 12;S wh 24 20 4;S wh 38 14 4;S wh 50 12 4;S wh 62 14 4;S wh 76 20 4
YE|h:CE1126,wh,bk|
YT|v:0055A4,wh,EF4135|
ZA|h:E03C31,001489|P wh 0,0 11,0 51,38 100,38 100,62 51,62 11,100 0,100;P 007749 0,2 6,2 46,42 100,42 100,58 46,58 6,98 0,98;P FFB612 0,12 46,50 0,88;P bk 0,18 38,50 0,82
ZM|s:198A00|R DE2010 70 50 10 50;R bk 80 50 10 50;R EF7D00 90 50 10 50;D EF7D00 85 25 8
ZW|h:006400,FFD200,D40000,bk,D40000,FFD200,006400|P wh 0,0 40,50 0,100;P bk 0,6 34,50 0,94;S D40000 14 50 12
`;

/** One drawn element of a compiled flag, in a 640 x 480 coordinate space. */
export interface TngFlagShape {
  /** Element: `rect`, `circle`, `ellipse` or `path`. */
  t: 'rect' | 'circle' | 'ellipse' | 'path';
  /** Fill colour (`#rrggbb`); for a stroked path the stroke colour. */
  f: string;
  /** Rectangle x, circle and ellipse centre x. */
  x?: number;
  /** Rectangle y, circle and ellipse centre y. */
  y?: number;
  /** Rectangle width. */
  w?: number;
  /** Rectangle height. */
  h?: number;
  /** Circle radius, ellipse x radius. */
  r?: number;
  /** Ellipse y radius. */
  ry?: number;
  /** Path data. */
  d?: string;
  /** Stroke width; when set the path is stroked instead of filled. */
  sw?: number;
  /** SVG transform of the element. */
  tr?: string;
}

const W = 640;
const H = 480;
const num = (n: number): number => Math.round(n * 10) / 10;
const px = (p: number): number => num((p * W) / 100);
const py = (p: number): number => num((p * H) / 100);
const hr = (p: number): number => num((p * H) / 100);

function col(c: string): string {
  return c === 'wh' ? '#ffffff' : c === 'bk' ? '#000000' : '#' + c.toLowerCase();
}

function starPath(cx: number, cy: number, r: number, rot: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot - 90 + i * 36) * Math.PI) / 180;
    const rr = i % 2 === 0 ? r : r * 0.382;
    pts.push(`${num(cx + rr * Math.cos(a))} ${num(cy + rr * Math.sin(a))}`);
  }
  return 'M' + pts.join('L') + 'Z';
}

function unionJack(x: number, y: number, w: number, h: number): TngFlagShape[] {
  const tr = `translate(${x} ${y}) scale(${num(w / 60)} ${num(h / 30)})`;
  const diag = 'M0 0L60 30M60 0L0 30';
  const cross = 'M30 0V30M0 15H60';
  return [
    { t: 'rect', f: '#012169', x: 0, y: 0, w: 60, h: 30, tr },
    { t: 'path', f: '#ffffff', d: diag, sw: 6, tr },
    { t: 'path', f: '#c8102e', d: diag, sw: 2, tr },
    { t: 'path', f: '#ffffff', d: cross, sw: 10, tr },
    { t: 'path', f: '#c8102e', d: cross, sw: 6, tr },
  ];
}

function overlay(tok: string, out: TngFlagShape[]): void {
  const a = tok.trim().split(/\s+/);
  const op = a[0];
  const n = (i: number): number => Number(a[i]);
  switch (op) {
    case 'D':
      out.push({ t: 'circle', f: col(a[1]), x: px(n(2)), y: py(n(3)), r: hr(n(4)) });
      break;
    case 'E':
      out.push({ t: 'ellipse', f: col(a[1]), x: px(n(2)), y: py(n(3)), r: px(n(4)), ry: py(n(5)) });
      break;
    case 'S':
      out.push({ t: 'path', f: col(a[1]), d: starPath(px(n(2)), py(n(3)), hr(n(4)), a[5] ? n(5) : 0) });
      break;
    case 'R':
      out.push({ t: 'rect', f: col(a[1]), x: px(n(2)), y: py(n(3)), w: px(n(4)), h: py(n(5)) });
      break;
    case 'P':
      out.push({ t: 'path', f: col(a[1]), d: 'M' + a.slice(2).map((p) => p.split(',').map((v, i) => (i === 0 ? px(Number(v)) : py(Number(v)))).join(' ')).join('L') + 'Z' });
      break;
    case 'X':
      out.push({ t: 'path', f: col(a[1]), d: `M0 0L${W} ${H}M${W} 0L0 ${H}`, sw: hr(n(2)) });
      break;
    case 'N':
    case 'K': {
      const xc = op === 'N' ? px(n(2)) : W / 2;
      const t = hr(op === 'N' ? n(3) : n(2));
      out.push({ t: 'rect', f: col(a[1]), x: num(xc - t / 2), y: 0, w: t, h: H });
      out.push({ t: 'rect', f: col(a[1]), x: 0, y: num(H / 2 - t / 2), w: W, h: t });
      break;
    }
    case 'Y': {
      const x = px(n(3));
      const y = py(n(4));
      const r = hr(n(5));
      out.push({ t: 'circle', f: col(a[1]), x, y, r });
      out.push({ t: 'circle', f: col(a[2]), x: num(x + hr(n(6))), y, r: num(r * 0.82) });
      break;
    }
    case 'J':
      out.push(...unionJack(px(n(1)), py(n(2)), px(n(3)), py(n(4))));
      break;
    default:
      break;
  }
}

const cache = new Map<string, TngFlagShape[] | null>();
let index: Map<string, string> | null = null;

function lines(): Map<string, string> {
  if (!index) {
    index = new Map();
    for (const l of TABLE.trim().split('\n')) index.set(l.slice(0, 2), l);
  }
  return index;
}

/** The ISO 3166-1 alpha-2 codes that have artwork (upper case), alphabetical. */
export function tngFlagCodes(): string[] {
  return [...lines().keys()];
}

/** True when the code has bundled artwork (case-insensitive). */
export function tngHasFlag(code: string | null | undefined): boolean {
  return !!code && lines().has(code.toUpperCase());
}

/**
 * The drawing of a flag as a list of shapes in a 640 x 480 space (4:3), or null for an unknown code. Compiled on first use and kept.
 *
 * @example
 * `tngFlagShapes('fr')` is three `rect` shapes.
 */
export function tngFlagShapes(code: string | null | undefined): TngFlagShape[] | null {
  const key = (code ?? '').toUpperCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  const line = lines().get(key);
  if (!line) {
    cache.set(key, null);
    return null;
  }
  const [, base, over = ''] = line.split('|');
  const shapes: TngFlagShape[] = [];
  const [kind, spec] = [base.slice(0, 1), base.slice(2)];
  if (kind === 's') shapes.push({ t: 'rect', f: col(spec), x: 0, y: 0, w: W, h: H });
  else {
    const parts = spec.split(',').map((p) => {
      const [c, w = '1'] = p.split('*');
      return { c, w: Number(w) };
    });
    const total = parts.reduce((s, p) => s + p.w, 0);
    let at = 0;
    for (const p of parts) {
      const size = (p.w / total) * (kind === 'h' ? H : W);
      const a = num(at);
      const b = num(at + size);
      // each stripe overlaps its neighbour by a hair so no seam shows at fractional sizes
      shapes.push(kind === 'h' ? { t: 'rect', f: col(p.c), x: 0, y: a, w: W, h: num(b - a + 0.6) } : { t: 'rect', f: col(p.c), x: a, y: 0, w: num(b - a + 0.6), h: H });
      at += size;
    }
  }
  for (const tok of over.split(';')) if (tok.trim()) overlay(tok, shapes);
  cache.set(key, shapes);
  return shapes;
}

function attrs(s: TngFlagShape): string {
  const tr = s.tr ? ` transform="${s.tr}"` : '';
  if (s.t === 'rect') return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${s.f}"${tr}/>`;
  if (s.t === 'circle') return `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.f}"${tr}/>`;
  if (s.t === 'ellipse') return `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.r}" ry="${s.ry}" fill="${s.f}"${tr}/>`;
  return s.sw ? `<path d="${s.d}" fill="none" stroke="${s.f}" stroke-width="${s.sw}"${tr}/>` : `<path d="${s.d}" fill="${s.f}"${tr}/>`;
}

/**
 * The flag as an SVG document string (viewBox 0 0 640 480, or the centre square for `1x1`), or an empty string for an unknown code.
 * Use it to save a file or to build your own markup; `tng-flag` draws the same shapes without strings.
 */
export function tngFlagSvg(code: string | null | undefined, ratio: TngFlagRatio = '4x3'): string {
  const shapes = tngFlagShapes(code);
  if (!shapes) return '';
  const box = ratio === '1x1' ? '80 0 480 480' : '0 0 640 480';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${shapes.map(attrs).join('')}</svg>`;
}

/**
 * The flag as a `data:image/svg+xml` URL, for an `<img>` or for the `flagUrl` input of `tng-phone-input` (`[flagUrl]="tngFlagDataUri"`).
 * Needs `data:` in the page's `img-src` policy; `tng-flag` itself does not.
 */
export function tngFlagDataUri(code: string | null | undefined, ratio: TngFlagRatio = '4x3'): string {
  const svg = tngFlagSvg(code, ratio);
  return svg ? 'data:image/svg+xml,' + encodeURIComponent(svg) : '';
}

/** Shape of the flag box: `4x3` (default, the usual flag) or `1x1` (the centre square). */
export type TngFlagRatio = '4x3' | '1x1';
