// Monthly home sales behind the map, written by update-stats.mjs. Real published figures only.
// Source: Nova Scotia Association of REALTORS, MLS Statistical Report, https://www.nsrealtors.ca/EN/Web/Public/Media/Housing-Statistics.aspx
// Each area is [homes sold, average price]. active is the homes for sale in all of Nova Scotia at the end of the month.
// The association doesn't publish homes for sale by area. To show your own permitted figures, add them to
// a month's line like this: ,"forSale":{"halifax":1234} and updates will keep them.
export const MONTHS={
"2026-11":{"active":4789,"all":[794,454853],"halifax":[375,597814],"valley":[108,380292],"south":[66,396945],"yarmouth":[15,231417],"northern":[123,314240],"highland":[41,269101],"capebreton":[66,250720]},
"2026-10":{"active":5354,"all":[885,450887],"halifax":[400,606656],"valley":[118,375674],"south":[94,410502],"yarmouth":[23,285594],"northern":[138,278641],"highland":[21,252532],"capebreton":[91,254196]},
"2026-09":{"active":5661,"all":[929,463312],"halifax":[434,585650],"valley":[142,385741],"south":[99,440308],"yarmouth":[18,317433],"northern":[123,328212],"highland":[43,297671],"capebreton":[70,271364]},
"2026-08":{"active":5643,"all":[997,467585],"halifax":[441,592675],"valley":[159,394019],"south":[105,455127],"yarmouth":[18,313944],"northern":[144,332251],"highland":[41,367859],"capebreton":[89,289859]},
"2026-07":{"active":5653,"all":[1075,465412],"halifax":[505,577503],"valley":[169,412233],"south":[101,450855],"yarmouth":[28,282000],"northern":[147,323857],"highland":[38,325576],"capebreton":[87,294263]},
"2026-06":{"active":5405,"all":[1190,481384],"halifax":[580,599016],"valley":[178,405751],"south":[108,462230],"yarmouth":[24,297750],"northern":[166,340044],"highland":[41,332278],"capebreton":[93,280181]},
"2026-05":{"active":4999,"all":[1093,498955],"halifax":[547,629270],"valley":[161,435823],"south":[90,449016],"yarmouth":[25,286831],"northern":[152,325480],"highland":[38,328761],"capebreton":[80,267892]},
"2026-04":{"active":4444,"all":[822,515846],"halifax":[424,657061],"valley":[107,408838],"south":[90,439984],"yarmouth":[24,267938],"northern":[101,346191],"highland":[21,370614],"capebreton":[55,234704]},
"2026-03":{"active":3601,"all":[747,478667],"halifax":[375,610101],"valley":[111,408264],"south":[60,410870],"yarmouth":[12,363075],"northern":[113,305272],"highland":[27,301910],"capebreton":[49,240873]},
"2026-02":{"active":3297,"all":[624,467926],"halifax":[307,594940],"valley":[76,408268],"south":[57,425003],"yarmouth":[12,238208],"northern":[94,308113],"highland":[32,338013],"capebreton":[46,248870]},
"2026-01":{"active":3315,"all":[496,435387],"halifax":[226,569778],"valley":[84,361056],"south":[48,340644],"yarmouth":[9,262978],"northern":[71,314135],"highland":[20,285545],"capebreton":[38,266345]},
"2025-12":{"active":3258,"all":[607,479280],"halifax":[314,596473],"valley":[82,403080],"south":[44,467184],"yarmouth":[13,245538],"northern":[89,310589],"highland":[18,411639],"capebreton":[47,250585]},
"2025-11":{"active":4168,"all":[754,469940],"halifax":[370,594365],"valley":[101,374487],"south":[70,486386],"yarmouth":[15,268533],"northern":[107,316413],"highland":[25,299634],"capebreton":[66,260215]},
"2025-10":{"active":4626,"all":[1078,464573],"halifax":[516,602837],"valley":[155,385911],"south":[98,406949],"yarmouth":[28,308244],"northern":[151,301306],"highland":[43,312574],"capebreton":[87,258389]},
"2025-09":{"active":4961,"all":[994,457658],"halifax":[417,583004],"valley":[145,380833],"south":[110,500565],"yarmouth":[32,281138],"northern":[152,334425],"highland":[49,360126],"capebreton":[89,270131]},
"2025-08":{"active":4980,"all":[1078,467148],"halifax":[477,603650],"valley":[151,387394],"south":[125,451783],"yarmouth":[25,329308],"northern":[164,335593],"highland":[48,322517],"capebreton":[88,249142]},
"2025-07":{"active":5032,"all":[1154,457812],"halifax":[524,580449],"valley":[175,377852],"south":[117,469418],"yarmouth":[26,294951],"northern":[176,322870],"highland":[48,312961],"capebreton":[88,268158]},
"2025-06":{"active":4878,"all":[1221,488760],"halifax":[611,618659],"valley":[174,413945],"south":[107,430435],"yarmouth":[24,336979],"northern":[157,317050],"highland":[55,319223],"capebreton":[93,271734]},
"2025-05":{"active":4593,"all":[1158,493136],"halifax":[582,626156],"valley":[175,408660],"south":[100,413737],"yarmouth":[13,310077],"northern":[162,322209],"highland":[44,289199],"capebreton":[82,302274]},
"2025-04":{"active":3954,"all":[1025,477925],"halifax":[511,603267],"valley":[153,396312],"south":[105,429016],"yarmouth":[23,277561],"northern":[137,321928],"highland":[27,327626],"capebreton":[69,240388]},
"2025-03":{"active":3544,"all":[820,477054],"halifax":[421,601250],"valley":[104,395809],"south":[81,377111],"yarmouth":[26,333323],"northern":[115,307557],"highland":[22,300191],"capebreton":[51,308000]},
"2025-02":{"active":3231,"all":[682,451969],"halifax":[339,590786],"valley":[104,352495],"south":[59,398910],"yarmouth":[8,304375],"northern":[93,299195],"highland":[26,271149],"capebreton":[53,197390]},
"2025-01":{"active":3164,"all":[558,449312],"halifax":[250,603575],"valley":[81,342824],"south":[54,432628],"yarmouth":[10,193490],"northern":[86,288410],"highland":[32,289223],"capebreton":[45,282185]}
};

