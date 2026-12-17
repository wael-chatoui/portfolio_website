import type { CSSProperties } from 'react';

// Runs while the page streams in, before first paint and before hydration: hides the title words (html.ph-attente)
// until main.ts plays the entrance, as the prototype's end-of-body script did. The timer is a failsafe if the effect never starts.
const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('ph-attente');setTimeout(function(){r.classList.remove('ph-attente')},6000)}})()`;

/** Pinned landscape of scenes 1 to 3 (inside .ph-monde, before the scenes): sky, ridges, hut, foreground ferns, veils. Positioned by main.ts. */
export default function Fixe() {
  return (
    <>
      <div className="ph-scene" id="ph-scene" aria-hidden="true">
        <div className="ph-fond">
          <i className="n" />
          <i className="a" />
          <i className="j" />
        </div>
        <div className="ph-stage" id="ph-stage">
          <svg className="ph-c ph-ciel" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="phNuit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#050818" />
                <stop offset=".45" stopColor="#101a3c" />
                <stop offset=".62" stopColor="#26305a" />
                <stop offset=".75" stopColor="#3b3a6a" />
              </linearGradient>
              <linearGradient id="phAube" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#1d2a58" />
                <stop offset=".28" stopColor="#4b4a8a" />
                <stop offset=".46" stopColor="#b4578a" />
                <stop offset=".57" stopColor="#ef7a5c" />
                <stop offset=".66" stopColor="#ffab49" />
                <stop offset=".74" stopColor="#ffd26a" />
              </linearGradient>
              <linearGradient id="phJour" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#245f8c" />
                <stop offset=".34" stopColor="#5d9bbf" />
                <stop offset=".52" stopColor="#a9cfd0" />
                <stop offset=".63" stopColor="#ffe6a6" />
                <stop offset=".74" stopColor="#ffd25c" />
              </linearGradient>
              <radialGradient id="phSoleil">
                <stop offset="0" stopColor="#fffdf0" />
                <stop offset=".55" stopColor="#fff0a8" />
                <stop offset="1" stopColor="#ffc233" />
              </radialGradient>
              <radialGradient id="phHalo1">
                <stop offset="0" stopColor="#ffe9a8" stopOpacity=".95" />
                <stop offset=".25" stopColor="#ffc45a" stopOpacity=".55" />
                <stop offset="1" stopColor="#ff9a3a" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="phHalo2">
                <stop offset="0" stopColor="#ffb04a" stopOpacity=".5" />
                <stop offset=".5" stopColor="#ff7a3a" stopOpacity=".2" />
                <stop offset="1" stopColor="#ff5a3a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="phRayG" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffe3a0" stopOpacity=".9" />
                <stop offset="1" stopColor="#ffe3a0" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="phNuage" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#7a6aa8" />
                <stop offset=".5" stopColor="#ff9a6a" />
                <stop offset="1" stopColor="#ffd27a" />
              </linearGradient>
              <linearGradient id="phLit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffc861" stopOpacity=".9" />
                <stop offset=".22" stopColor="#ff9d47" stopOpacity=".35" />
                <stop offset=".5" stopColor="#ff7a3a" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="phRim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="3200" y2="0">
                <stop offset="0" stopColor="#ffcf70" stopOpacity="0" />
                <stop offset=".26" stopColor="#ffcf70" stopOpacity=".25" />
                <stop offset=".4" stopColor="#ffe9a8" stopOpacity="1" />
                <stop offset=".62" stopColor="#ffd27a" stopOpacity=".8" />
                <stop offset="1" stopColor="#ffcf70" stopOpacity=".2" />
              </linearGradient>
              <radialGradient id="phBrume">
                <stop offset="0" stopColor="#cfd8ee" stopOpacity=".62" />
                <stop offset=".6" stopColor="#cfd8ee" stopOpacity=".25" />
                <stop offset="1" stopColor="#cfd8ee" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="phBrumeC">
                <stop offset="0" stopColor="#ffd48a" stopOpacity=".7" />
                <stop offset=".6" stopColor="#ffd48a" stopOpacity=".28" />
                <stop offset="1" stopColor="#ffd48a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="phToit" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#9a6538" />
                <stop offset=".5" stopColor="#6a4326" />
                <stop offset="1" stopColor="#3a2416" />
              </linearGradient>
              <linearGradient id="phOmbreToit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#000" stopOpacity="0" />
                <stop offset=".7" stopColor="#000" stopOpacity=".1" />
                <stop offset="1" stopColor="#000" stopOpacity=".5" />
              </linearGradient>
              <radialGradient id="phLampe">
                <stop offset="0" stopColor="#fff0b8" />
                <stop offset=".35" stopColor="#ffb347" stopOpacity=".9" />
                <stop offset="1" stopColor="#ff8a2a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="phInt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6a3a1c" />
                <stop offset=".5" stopColor="#ffb347" />
                <stop offset="1" stopColor="#ff9a3a" />
              </linearGradient>
              <linearGradient id="phSol" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffcb72" stopOpacity=".0" />
                <stop offset="1" stopColor="#ffb347" stopOpacity=".45" />
              </linearGradient>
            </defs>
            <rect className="ph-ciel-n" width="3200" height="900" fill="url(#phNuit)" />
            <rect className="ph-ciel-a" width="3200" height="900" fill="url(#phAube)" />
            <rect className="ph-ciel-j" width="3200" height="900" fill="url(#phJour)" />
            <g className="ph-etoiles" fill="#fff6dd">
              <circle cx="769" cy="58" r="1.5" opacity="0.5" />
              <circle cx="2288.5" cy="311.5" r="1" opacity="1" />
              <circle cx="331.5" cy="39.5" r="2" opacity="0.5" />
              <circle cx="1150" cy="84.5" r="1.5" opacity="0.5" />
              <circle cx="1256" cy="132.5" r="2" opacity="0.5" />
              <circle cx="406" cy="251" r="2" opacity="0.5" />
              <circle cx="972" cy="18" r="2" opacity="0.5" />
              <circle cx="1156.5" cy="355.5" r="2" opacity="1" />
              <circle cx="3095.5" cy="4" r="1.5" opacity="1" />
              <circle cx="102" cy="39.5" r="2.5" opacity="0.5" />
              <circle cx="905" cy="325.5" r="2" opacity="1" />
              <circle cx="2321.5" cy="24.5" r="1.5" opacity="0.5" />
              <circle cx="1826.5" cy="106" r="1" opacity="0.5" />
              <circle cx="1457.5" cy="4" r="2" opacity="0.5" />
              <circle cx="114" cy="230.5" r="1.5" opacity="0.5" />
              <circle cx="895" cy="397" r="1" opacity="0.5" />
              <circle cx="129" cy="148" r="1.5" opacity="0.5" />
              <circle cx="2343.5" cy="146.5" r="1" opacity="0.5" />
              <circle cx="624" cy="194.5" r="1.5" opacity="0.5" />
              <circle cx="218" cy="233.5" r="2.5" opacity="0.5" />
              <circle cx="823" cy="89.5" r="2" opacity="0.5" />
              <circle cx="1021" cy="385.5" r="1.5" opacity="1" />
              <circle cx="2701" cy="2.5" r="2" opacity="0.5" />
              <circle cx="522.5" cy="96" r="2.5" opacity="0.5" />
              <circle cx="3069" cy="193" r="2.5" opacity="0.5" />
              <circle cx="1942.5" cy="123" r="1" opacity="1" />
              <circle cx="1051" cy="46" r="1.5" opacity="0.5" />
              <circle cx="1531.5" cy="191.5" r="2.5" opacity="0.5" />
              <circle cx="1768.5" cy="12.5" r="2" opacity="1" />
              <circle cx="2351.5" cy="30.5" r="1.5" opacity="0.5" />
              <circle cx="220.5" cy="0" r="1" opacity="0.5" />
              <circle cx="1857.5" cy="353" r="1.5" opacity="0.5" />
              <circle cx="2964" cy="108" r="2.5" opacity="1" />
              <circle cx="1280.5" cy="23.5" r="2" opacity="0.5" />
              <circle cx="1197" cy="22" r="1.5" opacity="0.5" />
              <circle cx="1605" cy="106" r="2" opacity="0.5" />
              <circle cx="837.5" cy="140" r="1.5" opacity="0.5" />
              <circle cx="2153.5" cy="239" r="2" opacity="1" />
              <circle cx="808" cy="10" r="2" opacity="0.5" />
              <circle cx="1767.5" cy="68.5" r="2" opacity="0.5" />
              <circle cx="2713" cy="20.5" r="2" opacity="1" />
              <circle cx="2586" cy="12" r="2.5" opacity="1" />
              <circle cx="723" cy="103" r="1.5" opacity="1" />
              <circle cx="430.5" cy="144" r="1" opacity="0.5" />
              <circle cx="2854" cy="184.5" r="1" opacity="1" />
              <circle cx="183" cy="0.5" r="2.5" opacity="0.5" />
              <circle cx="450.5" cy="108" r="1" opacity="0.5" />
              <circle cx="1769.5" cy="24" r="1" opacity="0.5" />
              <circle cx="1065" cy="19.5" r="2" opacity="0.5" />
              <circle cx="1540.5" cy="30" r="1.5" opacity="1" />
              <circle cx="3140.5" cy="245" r="1" opacity="0.5" />
              <circle cx="2651" cy="34" r="1" opacity="0.5" />
              <circle cx="2091" cy="175" r="1.5" opacity="0.5" />
              <circle cx="2444.5" cy="348.5" r="2" opacity="0.5" />
              <circle cx="2183.5" cy="271" r="2" opacity="0.5" />
              <circle cx="1631.5" cy="368.5" r="1" opacity="0.5" />
              <circle cx="2218.5" cy="338" r="2.5" opacity="0.5" />
              <circle cx="73" cy="222" r="2.5" opacity="1" />
              <circle cx="3011" cy="115" r="1" opacity="0.5" />
              <circle cx="1559" cy="215" r="1.5" opacity="0.5" />
              <circle cx="1473" cy="258.5" r="2" opacity="0.5" />
              <circle cx="1993" cy="205.5" r="1.5" opacity="1" />
              <circle cx="94" cy="167.5" r="2" opacity="0.5" />
              <circle cx="2571.5" cy="8.5" r="2.5" opacity="1" />
              <circle cx="3022" cy="5.5" r="1.5" opacity="0.5" />
              <circle cx="3164" cy="52.5" r="1.5" opacity="0.5" />
              <circle cx="1945.5" cy="154.5" r="2.5" opacity="0.5" />
              <circle cx="1497" cy="393" r="2.5" opacity="0.5" />
              <circle cx="2973.5" cy="171.5" r="2.5" opacity="1" />
              <circle cx="1334" cy="292" r="2" opacity="0.5" />
              <circle cx="1718" cy="306" r="2" opacity="0.5" />
              <circle cx="856" cy="293" r="1" opacity="1" />
              <circle cx="2575" cy="102.5" r="2" opacity="0.5" />
              <circle cx="2843.5" cy="391" r="2.5" opacity="0.5" />
              <circle cx="2205.5" cy="201" r="2.5" opacity="0.5" />
              <circle cx="1858" cy="22" r="1" opacity="0.5" />
              <circle cx="1216.5" cy="202.5" r="2" opacity="1" />
              <circle cx="2822.5" cy="111.5" r="1.5" opacity="0.5" />
              <circle cx="2442" cy="64.5" r="1" opacity="0.5" />
              <circle cx="603.5" cy="73.5" r="1.5" opacity="1" />
              <circle cx="2226.5" cy="311" r="2" opacity="1" />
              <circle cx="592" cy="68" r="1" opacity="1" />
              <circle cx="302.5" cy="0" r="1.5" opacity="0.5" />
              <circle cx="284" cy="395.5" r="1.5" opacity="0.5" />
              <circle cx="2675.5" cy="227" r="2" opacity="0.5" />
              <circle cx="2263.5" cy="332" r="1.5" opacity="0.5" />
              <circle cx="1502.5" cy="57.5" r="1.5" opacity="0.5" />
              <circle cx="981" cy="216.5" r="1" opacity="0.5" />
              <circle cx="2374.5" cy="118" r="2" opacity="1" />
              <circle cx="939" cy="6.5" r="2" opacity="0.5" />
              <circle cx="2998" cy="163" r="2.5" opacity="1" />
              <circle cx="2268" cy="59.5" r="2" opacity="1" />
              <circle cx="75" cy="185" r="2" opacity="0.5" />
              <circle cx="1711.5" cy="381" r="2" opacity="0.5" />
              <circle cx="1985.5" cy="257.5" r="1.5" opacity="0.5" />
              <circle cx="2607" cy="276" r="2" opacity="1" />
              <circle cx="2468.5" cy="98.5" r="1" opacity="0.5" />
              <circle cx="1864.5" cy="137" r="1.5" opacity="0.5" />
              <circle cx="1702.5" cy="296.5" r="1" opacity="0.5" />
              <circle cx="1952" cy="211" r="2.5" opacity="1" />
              <circle cx="1188" cy="97.5" r="2" opacity="0.5" />
              <circle cx="3072.5" cy="317.5" r="2.5" opacity="0.5" />
              <circle cx="1227" cy="75" r="2.5" opacity="0.5" />
              <circle cx="1147.5" cy="145.5" r="1" opacity="0.5" />
              <circle cx="1007" cy="2.5" r="2" opacity="0.5" />
              <circle cx="1199.5" cy="36.5" r="2.5" opacity="0.5" />
              <circle cx="1278" cy="397.5" r="1.5" opacity="0.5" />
              <circle cx="1329" cy="205" r="1.5" opacity="0.5" />
              <circle cx="39" cy="42" r="2" opacity="0.5" />
              <circle cx="1701" cy="16.5" r="1.5" opacity="0.5" />
            </g>
            <g className="ph-nuages">
              <g>
                <ellipse cx="1020" cy="215" rx="270" ry="20" fill="url(#phNuage)" />
                <ellipse cx="1101" cy="201" rx="148.5" ry="16" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="898.5" cy="207" rx="102.6" ry="12" fill="url(#phNuage)" opacity=".7" />
              </g>
              <g>
                <ellipse cx="1780" cy="160" rx="330" ry="18" fill="url(#phNuage)" />
                <ellipse cx="1879" cy="147.4" rx="181.50000000000003" ry="14.4" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="1631.5" cy="152.8" rx="125.4" ry="10.799999999999999" fill="url(#phNuage)" opacity=".7" />
              </g>
              <g>
                <ellipse cx="2350" cy="250" rx="280" ry="16" fill="url(#phNuage)" />
                <ellipse cx="2434" cy="238.8" rx="154" ry="12.8" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="2224" cy="243.6" rx="106.4" ry="9.6" fill="url(#phNuage)" opacity=".7" />
              </g>
              <g>
                <ellipse cx="660" cy="330" rx="200" ry="13" fill="url(#phNuage)" />
                <ellipse cx="720" cy="320.9" rx="110.00000000000001" ry="10.4" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="570" cy="324.8" rx="76" ry="7.8" fill="url(#phNuage)" opacity=".7" />
              </g>
              <g>
                <ellipse cx="1400" cy="330" rx="240" ry="12" fill="url(#phNuage)" />
                <ellipse cx="1472" cy="321.6" rx="132" ry="9.600000000000001" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="1292" cy="325.2" rx="91.2" ry="7.199999999999999" fill="url(#phNuage)" opacity=".7" />
              </g>
              <g>
                <ellipse cx="2850" cy="220" rx="260" ry="15" fill="url(#phNuage)" />
                <ellipse cx="2928" cy="209.5" rx="143" ry="12" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="2733" cy="214" rx="98.8" ry="9" fill="url(#phNuage)" opacity=".7" />
              </g>
              <g>
                <ellipse cx="260" cy="190" rx="240" ry="14" fill="url(#phNuage)" />
                <ellipse cx="332" cy="180.2" rx="132" ry="11.200000000000001" fill="url(#phNuage)" opacity=".8" />
                <ellipse cx="152" cy="184.4" rx="91.2" ry="8.4" fill="url(#phNuage)" opacity=".7" />
              </g>
            </g>
            <g className="ph-soleil" transform="translate(1500 640)">
              <g className="ph-halos">
                <circle r="980" fill="url(#phHalo2)" />
                <circle r="430" fill="url(#phHalo1)" />
              </g>
              <g className="ph-rayons" fill="url(#phRayG)">
                <path d="M0 0L-447 -2358L-239 -2388Z" opacity="0.5" />
                <path d="M0 0L270.5 -2384.5L422 -2362.5Z" opacity="0.5" />
                <path d="M0 0L1052.5 -2157L1273 -2034.5Z" opacity="0.5" />
                <path d="M0 0L1642.5 -1750L1865.5 -1509.5Z" opacity="0.5" />
                <path d="M0 0L2125.5 -1115L2209.5 -937Z" opacity="0.5" />
                <path d="M0 0L2345 -510L2380.5 -306.5Z" opacity="0.5" />
                <path d="M0 0L2388.5 237L2357.5 450Z" opacity="0.5" />
                <path d="M0 0L2254 825L2121 1122.5Z" opacity="0.5" />
                <path d="M0 0L1869 1505.5L1711 1683Z" opacity="0.5" />
                <path d="M0 0L1511.5 1864L1247 2051Z" opacity="0.5" />
                <path d="M0 0L810.5 2259L533 2340Z" opacity="0.5" />
              </g>
              <circle r="64" fill="url(#phSoleil)" />
              <circle r="64" fill="none" stroke="#fff6cf" strokeOpacity=".5" strokeWidth="3" />
            </g>
          </svg>
          <svg className="ph-c ph-r1" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <path id="phR1" d="M-40 900L-40 403.5L-26 400.5L-12 397L2 393.5L16 390.5L30 388L44 387L58 387L72 388.5L86 391.5L100 396L114 402L128 409L142 417L156 425L170 433.5L184 441.5L198 449L212 455L226 460.5L240 464L254 466L268 467L282 466L296 464.5L310 461.5L324 458L338 454L352 450L366 445.5L380 441L394 436.5L408 432L422 427.5L436 422.5L450 417.5L464 412L478 406L492 399.5L506 392L520 384.5L534 376.5L548 368L562 360L576 352L590 345.5L604 339.5L618 335L632 332L646 331L660 332L674 334L688 338L702 343.5L716 350L730 357L744 364.5L758 372L772 379L786 385.5L800 391.5L814 396.5L828 400.5L842 403.5L856 406L870 408L884 409.5L898 410.5L912 412L926 413.5L940 415.5L954 418L968 420.5L982 423.5L996 426.5L1010 429L1024 432L1038 434L1052 436L1066 437L1080 437.5L1094 437L1108 436.5L1122 435L1136 434L1150 433L1164 433L1178 433.5L1192 435L1206 437.5L1220 442L1234 447.5L1248 454.5L1262 462.5L1276 471.5L1290 481.5L1304 491.5L1318 502L1332 511.5L1346 521L1360 529L1374 536.5L1388 542.5L1402 547.5L1416 552L1430 555L1444 557.5L1458 559L1472 560.5L1486 562L1500 563L1514 564.5L1528 565.5L1542 567L1556 568L1570 569L1584 569L1598 568.5L1612 567.5L1626 565L1640 561.5L1654 557L1668 551.5L1682 545.5L1696 538L1710 531L1724 523L1738 516L1752 509L1766 503L1780 498L1794 494L1808 491L1822 489.5L1836 488.5L1850 488.5L1864 489L1878 489.5L1892 490L1906 490L1920 489.5L1934 488L1948 485.5L1962 482.5L1976 478.5L1990 474L2004 468.5L2018 463L2032 457.5L2046 452L2060 447L2074 442L2088 437.5L2102 434L2116 430.5L2130 427L2144 423L2158 419L2172 414.5L2186 409L2200 402.5L2214 394.5L2228 385.5L2242 375.5L2256 364L2270 351.5L2284 338.5L2298 325.5L2312 312L2326 299.5L2340 287.5L2354 276L2368 266.5L2382 257.5L2396 250.5L2410 244.5L2424 239.5L2438 236L2452 233L2466 231L2480 229.5L2494 228.5L2508 227.5L2522 226.5L2536 226L2550 226L2564 226.5L2578 227.5L2592 229.5L2606 232.5L2620 237L2634 242L2648 249L2662 257L2676 265.5L2690 275.5L2704 285.5L2718 296L2732 306L2746 315.5L2760 324.5L2774 331.5L2788 337.5L2802 342L2816 344.5L2830 345.5L2844 345.5L2858 344L2872 341.5L2886 338L2900 334.5L2914 331L2928 327.5L2942 324.5L2956 321.5L2970 319.5L2984 317.5L2998 316.5L3012 315L3026 314.5L3040 313.5L3054 312.5L3068 312L3082 311L3096 310L3110 309.5L3124 309L3138 309.5L3152 310.5L3166 312.5L3180 316L3194 321L3208 328L3222 336L3236 346L3236 900Z" />
            </defs>
            <use href="#phR1" className="ph-n" />
            <use href="#phR1" className="ph-j" />
            <use href="#phR1" className="ph-lit" />
            <path className="ph-rim" d="M-40 403.5L-26 400.5L-12 397L2 393.5L16 390.5L30 388L44 387L58 387L72 388.5L86 391.5L100 396L114 402L128 409L142 417L156 425L170 433.5L184 441.5L198 449L212 455L226 460.5L240 464L254 466L268 467L282 466L296 464.5L310 461.5L324 458L338 454L352 450L366 445.5L380 441L394 436.5L408 432L422 427.5L436 422.5L450 417.5L464 412L478 406L492 399.5L506 392L520 384.5L534 376.5L548 368L562 360L576 352L590 345.5L604 339.5L618 335L632 332L646 331L660 332L674 334L688 338L702 343.5L716 350L730 357L744 364.5L758 372L772 379L786 385.5L800 391.5L814 396.5L828 400.5L842 403.5L856 406L870 408L884 409.5L898 410.5L912 412L926 413.5L940 415.5L954 418L968 420.5L982 423.5L996 426.5L1010 429L1024 432L1038 434L1052 436L1066 437L1080 437.5L1094 437L1108 436.5L1122 435L1136 434L1150 433L1164 433L1178 433.5L1192 435L1206 437.5L1220 442L1234 447.5L1248 454.5L1262 462.5L1276 471.5L1290 481.5L1304 491.5L1318 502L1332 511.5L1346 521L1360 529L1374 536.5L1388 542.5L1402 547.5L1416 552L1430 555L1444 557.5L1458 559L1472 560.5L1486 562L1500 563L1514 564.5L1528 565.5L1542 567L1556 568L1570 569L1584 569L1598 568.5L1612 567.5L1626 565L1640 561.5L1654 557L1668 551.5L1682 545.5L1696 538L1710 531L1724 523L1738 516L1752 509L1766 503L1780 498L1794 494L1808 491L1822 489.5L1836 488.5L1850 488.5L1864 489L1878 489.5L1892 490L1906 490L1920 489.5L1934 488L1948 485.5L1962 482.5L1976 478.5L1990 474L2004 468.5L2018 463L2032 457.5L2046 452L2060 447L2074 442L2088 437.5L2102 434L2116 430.5L2130 427L2144 423L2158 419L2172 414.5L2186 409L2200 402.5L2214 394.5L2228 385.5L2242 375.5L2256 364L2270 351.5L2284 338.5L2298 325.5L2312 312L2326 299.5L2340 287.5L2354 276L2368 266.5L2382 257.5L2396 250.5L2410 244.5L2424 239.5L2438 236L2452 233L2466 231L2480 229.5L2494 228.5L2508 227.5L2522 226.5L2536 226L2550 226L2564 226.5L2578 227.5L2592 229.5L2606 232.5L2620 237L2634 242L2648 249L2662 257L2676 265.5L2690 275.5L2704 285.5L2718 296L2732 306L2746 315.5L2760 324.5L2774 331.5L2788 337.5L2802 342L2816 344.5L2830 345.5L2844 345.5L2858 344L2872 341.5L2886 338L2900 334.5L2914 331L2928 327.5L2942 324.5L2956 321.5L2970 319.5L2984 317.5L2998 316.5L3012 315L3026 314.5L3040 313.5L3054 312.5L3068 312L3082 311L3096 310L3110 309.5L3124 309L3138 309.5L3152 310.5L3166 312.5L3180 316L3194 321L3208 328L3222 336L3236 346" />
            <g className="ph-br ph-br-f">
              <ellipse cx="369.5" cy="527.5" rx="639.5" ry="72.5" />
              <ellipse cx="567.5" cy="528" rx="452.5" ry="44.5" />
              <ellipse cx="1027.5" cy="552.5" rx="623.5" ry="57" />
              <ellipse cx="1386.5" cy="545" rx="616.5" ry="56" />
              <ellipse cx="1761.5" cy="520" rx="623" ry="64" />
              <ellipse cx="1993.5" cy="527.5" rx="540.5" ry="72" />
              <ellipse cx="2258" cy="522.5" rx="478.5" ry="62" />
              <ellipse cx="2584" cy="535.5" rx="495.5" ry="58" />
              <ellipse cx="2886" cy="538.5" rx="442" ry="53" />
              <ellipse cx="3365" cy="543" rx="607.5" ry="70" />
              <ellipse cx="3556.5" cy="545.5" rx="525.5" ry="61" />
            </g>
            <g className="ph-br ph-br-c">
              <ellipse cx="369.5" cy="527.5" rx="639.5" ry="72.5" />
              <ellipse cx="567.5" cy="528" rx="452.5" ry="44.5" />
              <ellipse cx="1027.5" cy="552.5" rx="623.5" ry="57" />
              <ellipse cx="1386.5" cy="545" rx="616.5" ry="56" />
              <ellipse cx="1761.5" cy="520" rx="623" ry="64" />
              <ellipse cx="1993.5" cy="527.5" rx="540.5" ry="72" />
              <ellipse cx="2258" cy="522.5" rx="478.5" ry="62" />
              <ellipse cx="2584" cy="535.5" rx="495.5" ry="58" />
              <ellipse cx="2886" cy="538.5" rx="442" ry="53" />
              <ellipse cx="3365" cy="543" rx="607.5" ry="70" />
              <ellipse cx="3556.5" cy="545.5" rx="525.5" ry="61" />
            </g>
          </svg>
          <svg className="ph-c ph-r2" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <path id="phR2" d="M-40 900L-40 505L-26 505.5L-12 504.5L2 502L16 498L30 493L44 487.5L58 483L72 479L86 477L100 476.5L114 478L128 480L142 483.5L156 486.5L170 489.5L184 491L198 491.5L212 491L226 489.5L240 487.5L254 486L268 485L282 485.5L296 487.5L310 491L324 496L338 501.5L352 506.5L366 511.5L380 515L394 517.5L408 518L422 517L436 515L450 512.5L464 510L478 508.5L492 508L506 508.5L520 510.5L534 512.5L548 515L562 517L576 518L590 517L604 515L618 511L632 506L646 500.5L660 495L674 490.5L688 487.5L702 486L716 486L730 487.5L744 490L758 493.5L772 496.5L786 498.5L800 500L814 500L828 499.5L842 498.5L856 497.5L870 497L884 498L898 500.5L912 505L926 510.5L940 517L954 523.5L968 530L982 535L996 539L1010 540.5L1024 541L1038 540L1052 538L1066 536L1080 534L1094 533L1108 533.5L1122 535L1136 537.5L1150 541L1164 544L1178 546.5L1192 548L1206 548L1220 547L1234 545.5L1248 543L1262 540.5L1276 539.5L1290 539.5L1304 541.5L1318 545.5L1332 551L1346 558L1360 565.5L1374 573L1388 580L1402 586L1416 590L1430 593L1444 595L1458 596L1472 597L1486 598.5L1500 600.5L1514 603.5L1528 607.5L1542 612L1556 616.5L1570 620L1584 622.5L1598 623L1612 621L1626 617.5L1640 612L1654 605L1668 597.5L1682 590L1696 583L1710 577.5L1724 573L1738 570L1752 568L1766 566L1780 564L1794 561L1808 557.5L1822 552.5L1836 546.5L1850 539.5L1864 533L1878 526.5L1892 521.5L1906 518L1920 516L1934 515.5L1948 516.5L1962 518L1976 519.5L1990 520.5L2004 520L2018 518L2032 514L2046 508.5L2060 502.5L2074 495.5L2088 489L2102 483.5L2116 478.5L2130 475L2144 472.5L2158 470.5L2172 469L2186 467L2200 464L2214 459.5L2228 454L2242 447.5L2256 440.5L2270 433.5L2284 427L2298 422L2312 419.5L2326 418.5L2340 420L2354 423.5L2368 428.5L2382 434L2396 439.5L2410 445L2424 449.5L2438 453L2452 456L2466 458.5L2480 461.5L2494 465.5L2508 470.5L2522 477L2536 485L2550 494L2564 503.5L2578 513L2592 521.5L2606 529L2620 534L2634 537.5L2648 538.5L2662 538L2676 536.5L2690 535L2704 533L2718 532L2732 532L2746 533L2760 534.5L2774 535.5L2788 536.5L2802 536.5L2816 535.5L2830 532L2844 527.5L2858 521.5L2872 515L2886 508.5L2900 502.5L2914 497.5L2928 494.5L2942 493L2956 493L2970 494L2984 495L2998 496.5L3012 497L3026 496.5L3040 494.5L3054 491.5L3068 487.5L3082 483.5L3096 480L3110 477.5L3124 476.5L3138 477L3152 478.5L3166 481.5L3180 485L3194 488L3208 490.5L3222 492L3236 492L3236 900Z" />
            </defs>
            <use href="#phR2" className="ph-n" />
            <use href="#phR2" className="ph-j" />
            <use href="#phR2" className="ph-lit" />
            <path className="ph-rim" d="M-40 505L-26 505.5L-12 504.5L2 502L16 498L30 493L44 487.5L58 483L72 479L86 477L100 476.5L114 478L128 480L142 483.5L156 486.5L170 489.5L184 491L198 491.5L212 491L226 489.5L240 487.5L254 486L268 485L282 485.5L296 487.5L310 491L324 496L338 501.5L352 506.5L366 511.5L380 515L394 517.5L408 518L422 517L436 515L450 512.5L464 510L478 508.5L492 508L506 508.5L520 510.5L534 512.5L548 515L562 517L576 518L590 517L604 515L618 511L632 506L646 500.5L660 495L674 490.5L688 487.5L702 486L716 486L730 487.5L744 490L758 493.5L772 496.5L786 498.5L800 500L814 500L828 499.5L842 498.5L856 497.5L870 497L884 498L898 500.5L912 505L926 510.5L940 517L954 523.5L968 530L982 535L996 539L1010 540.5L1024 541L1038 540L1052 538L1066 536L1080 534L1094 533L1108 533.5L1122 535L1136 537.5L1150 541L1164 544L1178 546.5L1192 548L1206 548L1220 547L1234 545.5L1248 543L1262 540.5L1276 539.5L1290 539.5L1304 541.5L1318 545.5L1332 551L1346 558L1360 565.5L1374 573L1388 580L1402 586L1416 590L1430 593L1444 595L1458 596L1472 597L1486 598.5L1500 600.5L1514 603.5L1528 607.5L1542 612L1556 616.5L1570 620L1584 622.5L1598 623L1612 621L1626 617.5L1640 612L1654 605L1668 597.5L1682 590L1696 583L1710 577.5L1724 573L1738 570L1752 568L1766 566L1780 564L1794 561L1808 557.5L1822 552.5L1836 546.5L1850 539.5L1864 533L1878 526.5L1892 521.5L1906 518L1920 516L1934 515.5L1948 516.5L1962 518L1976 519.5L1990 520.5L2004 520L2018 518L2032 514L2046 508.5L2060 502.5L2074 495.5L2088 489L2102 483.5L2116 478.5L2130 475L2144 472.5L2158 470.5L2172 469L2186 467L2200 464L2214 459.5L2228 454L2242 447.5L2256 440.5L2270 433.5L2284 427L2298 422L2312 419.5L2326 418.5L2340 420L2354 423.5L2368 428.5L2382 434L2396 439.5L2410 445L2424 449.5L2438 453L2452 456L2466 458.5L2480 461.5L2494 465.5L2508 470.5L2522 477L2536 485L2550 494L2564 503.5L2578 513L2592 521.5L2606 529L2620 534L2634 537.5L2648 538.5L2662 538L2676 536.5L2690 535L2704 533L2718 532L2732 532L2746 533L2760 534.5L2774 535.5L2788 536.5L2802 536.5L2816 535.5L2830 532L2844 527.5L2858 521.5L2872 515L2886 508.5L2900 502.5L2914 497.5L2928 494.5L2942 493L2956 493L2970 494L2984 495L2998 496.5L3012 497L3026 496.5L3040 494.5L3054 491.5L3068 487.5L3082 483.5L3096 480L3110 477.5L3124 476.5L3138 477L3152 478.5L3166 481.5L3180 485L3194 488L3208 490.5L3222 492L3236 492" />
            <g className="ph-br ph-br-f">
              <ellipse cx="133" cy="607.5" rx="403" ry="70.5" />
              <ellipse cx="462" cy="603" rx="386.5" ry="65.5" />
              <ellipse cx="1103.5" cy="620" rx="638.5" ry="80" />
              <ellipse cx="1371" cy="601.5" rx="604" ry="71" />
              <ellipse cx="1664" cy="637.5" rx="627" ry="83" />
              <ellipse cx="1843" cy="609" rx="427" ry="69.5" />
              <ellipse cx="2387" cy="635" rx="593.5" ry="55" />
              <ellipse cx="2462" cy="621.5" rx="396" ry="50.5" />
              <ellipse cx="3039.5" cy="614.5" rx="600" ry="74" />
              <ellipse cx="3301.5" cy="630" rx="561" ry="75" />
              <ellipse cx="3616" cy="606" rx="497" ry="53" />
            </g>
            <g className="ph-br ph-br-c">
              <ellipse cx="133" cy="607.5" rx="403" ry="70.5" />
              <ellipse cx="462" cy="603" rx="386.5" ry="65.5" />
              <ellipse cx="1103.5" cy="620" rx="638.5" ry="80" />
              <ellipse cx="1371" cy="601.5" rx="604" ry="71" />
              <ellipse cx="1664" cy="637.5" rx="627" ry="83" />
              <ellipse cx="1843" cy="609" rx="427" ry="69.5" />
              <ellipse cx="2387" cy="635" rx="593.5" ry="55" />
              <ellipse cx="2462" cy="621.5" rx="396" ry="50.5" />
              <ellipse cx="3039.5" cy="614.5" rx="600" ry="74" />
              <ellipse cx="3301.5" cy="630" rx="561" ry="75" />
              <ellipse cx="3616" cy="606" rx="497" ry="53" />
            </g>
          </svg>
          <svg className="ph-c ph-r3" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <path id="phR3" d="M-40 900L-40 645.5L-28 645L-16 645.5L-4 646L8 647.5L20 648.5L32 650.5L44 652.5L56 654.5L68 657L80 659.5L92 662.5L104 665L116 667.5L128 670.5L140 672.5L152 675L164 677L176 679L188 680.5L200 681.5L212 682.5L224 683L236 683.5L248 683.5L260 683L272 682.5L284 682L296 681L308 680.5L320 679.5L332 678.5L344 677.5L356 676.5L368 676L380 675.5L392 675L404 675L416 675L428 675.5L440 676L452 676.5L464 677.5L476 678L488 679L500 680L512 681L524 682L536 683L548 683.5L560 684L572 684L584 684L596 684L608 683L620 682L632 681L644 679L656 677.5L668 675L680 673L692 670L704 667.5L716 665L728 662L740 659.5L752 657L764 654.5L776 652.5L788 650.5L800 649L812 647.5L824 646.5L836 646L848 645.5L860 646L872 646L884 647L896 648L908 649L920 650.5L932 652L944 653.5L956 655.5L968 657L980 658.5L992 660L1004 661.5L1016 662.5L1028 663L1040 664L1052 664L1064 664.5L1076 664L1088 663.5L1100 662.5L1112 661.5L1124 660L1136 658L1148 655.5L1160 653L1172 650L1184 646.5L1196 642.5L1208 638.5L1220 633.5L1232 628.5L1244 623L1256 617.5L1268 611.5L1280 605L1292 598.5L1304 592L1316 585L1328 578L1340 571L1352 564L1364 557.5L1376 550.5L1388 544L1400 537.5L1412 531.5L1424 526L1436 520.5L1448 515.5L1460 511L1472 506.5L1484 503L1496 499.5L1508 496.5L1520 494L1532 491.5L1544 489.5L1556 488L1568 486.5L1580 485L1592 484L1604 483.5L1616 482.5L1628 482L1640 481.5L1652 481L1664 481L1676 480.5L1688 480.5L1700 480.5L1712 480.5L1724 480L1736 480L1748 480L1760 480L1772 480L1784 480L1796 480L1808 480L1820 480L1832 480L1844 480L1856 480L1868 480L1880 480L1892 480L1904 480L1916 480L1928 480L1940 480L1952 480L1964 480L1976 480L1988 480L2000 480L2012 480L2024 480L2036 480L2048 480L2060 480L2072 480L2084 480L2096 480L2108 480L2120 480L2132 480L2144 480L2156 480.5L2168 480.5L2180 480.5L2192 480.5L2204 481L2216 481L2228 481.5L2240 482L2252 482.5L2264 483L2276 483.5L2288 484.5L2300 485.5L2312 486.5L2324 488L2336 489.5L2348 491L2360 492.5L2372 494.5L2384 497L2396 499.5L2408 502L2420 505L2432 508L2444 511.5L2456 515L2468 518.5L2480 522.5L2492 527L2504 531.5L2516 536L2528 541L2540 546L2552 551.5L2564 556.5L2576 562L2588 567L2600 572L2612 577L2624 581L2636 585L2648 588.5L2660 591L2672 593.5L2684 595L2696 595.5L2708 595.5L2720 595L2732 593.5L2744 591.5L2756 589.5L2768 586.5L2780 583.5L2792 580.5L2804 577L2816 573.5L2828 570L2840 566.5L2852 563L2864 560L2876 557L2888 554.5L2900 552L2912 550L2924 548.5L2936 547.5L2948 546.5L2960 546L2972 545.5L2984 545.5L2996 546L3008 546.5L3020 547L3032 547.5L3044 548.5L3056 549.5L3068 550L3080 550.5L3092 551.5L3104 551.5L3116 552L3128 552L3140 551.5L3152 551L3164 550.5L3176 549.5L3188 548.5L3200 547L3212 546L3224 544.5L3236 543L3236 900Z" />
              <path id="phR3c" d="M-48 651a18 16.5 0 1 1 36 0a18 16.5 0 1 1 -36 0ZM-33 653.5a21 19.5 0 1 1 42 0a21 19.5 0 1 1 -42 0ZM-12.5 657.5a20.5 18.5 0 1 1 40.5 0a20.5 18.5 0 1 1 -40.5 0ZM-1 658a26.5 24.5 0 1 1 53 0a26.5 24.5 0 1 1 -53 0ZM26.5 661.5a16 15 0 1 1 32 0a16 15 0 1 1 -32 0ZM49.5 667.5a19 17.5 0 1 1 37.5 0a19 17.5 0 1 1 -37.5 0ZM68 670a24.5 22.5 0 1 1 49 0a24.5 22.5 0 1 1 -49 0ZM88.5 673.5a20 18 0 1 1 39.5 0a20 18 0 1 1 -39.5 0ZM112 680a21.5 20 0 1 1 43.5 0a21.5 20 0 1 1 -43.5 0ZM131 685a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM148 686.5a25 23 0 1 1 50 0a25 23 0 1 1 -50 0ZM180.5 687.5a16 14.5 0 1 1 31.5 0a16 14.5 0 1 1 -31.5 0ZM188.5 691a23.5 21.5 0 1 1 47 0a23.5 21.5 0 1 1 -47 0ZM214 693a24.5 22.5 0 1 1 48.5 0a24.5 22.5 0 1 1 -48.5 0ZM244.5 691a19.5 18 0 1 1 39 0a19.5 18 0 1 1 -39 0ZM273 688.5a16.5 15 0 1 1 32.5 0a16.5 15 0 1 1 -32.5 0ZM282 692a23 21 0 1 1 45.5 0a23 21 0 1 1 -45.5 0ZM305.5 689a17.5 16 0 1 1 35 0a17.5 16 0 1 1 -35 0ZM324.5 685a25 23 0 1 1 50 0a25 23 0 1 1 -50 0ZM354.5 683.5a19.5 18 0 1 1 39 0a19.5 18 0 1 1 -39 0ZM364 685a26 24 0 1 1 52 0a26 24 0 1 1 -52 0ZM381.5 683a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM401 684.5a22.5 21 0 1 1 45.5 0a22.5 21 0 1 1 -45.5 0ZM428 686a17.5 16 0 1 1 35 0a17.5 16 0 1 1 -35 0ZM444.5 685.5a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM459 690a27 25 0 1 1 54 0a27 25 0 1 1 -54 0ZM489.5 686a15 14 0 1 1 30 0a15 14 0 1 1 -30 0ZM515 687a16.5 15 0 1 1 33 0a16.5 15 0 1 1 -33 0ZM538 690.5a17.5 16 0 1 1 35 0a17.5 16 0 1 1 -35 0ZM557.5 693.5a15 14 0 1 1 30 0a15 14 0 1 1 -30 0ZM578.5 693.5a20 18.5 0 1 1 40 0a20 18.5 0 1 1 -40 0ZM606.5 689a19.5 18 0 1 1 39 0a19.5 18 0 1 1 -39 0ZM635.5 685a18 16.5 0 1 1 36 0a18 16.5 0 1 1 -36 0ZM645 683.5a29.5 27 0 1 1 58.5 0a29.5 27 0 1 1 -58.5 0ZM680.5 673.5a17.5 16 0 1 1 35 0a17.5 16 0 1 1 -35 0ZM706 672a20.5 18.5 0 1 1 40.5 0a20.5 18.5 0 1 1 -40.5 0ZM718 668a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM738.5 664a24 22.5 0 1 1 48.5 0a24 22.5 0 1 1 -48.5 0ZM766 656a15 14 0 1 1 30.5 0a15 14 0 1 1 -30.5 0ZM778.5 656a24 22.5 0 1 1 48.5 0a24 22.5 0 1 1 -48.5 0ZM799 657.5a22.5 21 0 1 1 45 0a22.5 21 0 1 1 -45 0ZM819.5 651.5a19.5 18 0 1 1 39.5 0a19.5 18 0 1 1 -39.5 0ZM844.5 655a19 17.5 0 1 1 37.5 0a19 17.5 0 1 1 -37.5 0ZM863 654a20 18 0 1 1 39.5 0a20 18 0 1 1 -39.5 0ZM872.5 658.5a26.5 24.5 0 1 1 53 0a26.5 24.5 0 1 1 -53 0ZM901.5 656.5a18 16.5 0 1 1 35.5 0a18 16.5 0 1 1 -35.5 0ZM922 660.5a19 17.5 0 1 1 37.5 0a19 17.5 0 1 1 -37.5 0ZM934.5 664a22.5 20.5 0 1 1 45 0a22.5 20.5 0 1 1 -45 0ZM951 671a29 27 0 1 1 58 0a29 27 0 1 1 -58 0ZM983 671a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM1006 672a22 20 0 1 1 44 0a22 20 0 1 1 -44 0ZM1019.5 672a27.5 25.5 0 1 1 55 0a27.5 25.5 0 1 1 -55 0ZM1053.5 671a19.5 18 0 1 1 39.5 0a19.5 18 0 1 1 -39.5 0ZM1076 667a14.5 13.5 0 1 1 29.5 0a14.5 13.5 0 1 1 -29.5 0ZM1085 671a29 26.5 0 1 1 57.5 0a29 26.5 0 1 1 -57.5 0ZM1115.5 664.5a17 15.5 0 1 1 33.5 0a17 15.5 0 1 1 -33.5 0ZM1132.5 661a23.5 21.5 0 1 1 46.5 0a23.5 21.5 0 1 1 -46.5 0ZM1162 655.5a22 20.5 0 1 1 44 0a22 20.5 0 1 1 -44 0ZM1185.5 649.5a24 22 0 1 1 48 0a24 22 0 1 1 -48 0ZM1207 637.5a23.5 21.5 0 1 1 46.5 0a23.5 21.5 0 1 1 -46.5 0ZM1240 623a16 15 0 1 1 32 0a16 15 0 1 1 -32 0ZM1262.5 610.5a17.5 16 0 1 1 35 0a17.5 16 0 1 1 -35 0ZM1284 600a14 13 0 1 1 28 0a14 13 0 1 1 -28 0ZM1302.5 586a23 21 0 1 1 46 0a23 21 0 1 1 -46 0ZM1325.5 575.5a27 25 0 1 1 54.5 0a27 25 0 1 1 -54.5 0ZM1347 560a28 26 0 1 1 56 0a28 26 0 1 1 -56 0ZM1379 545a15 14 0 1 1 30 0a15 14 0 1 1 -30 0ZM1397 537a19 17.5 0 1 1 38.5 0a19 17.5 0 1 1 -38.5 0ZM2424.5 523a24.5 22.5 0 1 1 48.5 0a24.5 22.5 0 1 1 -48.5 0ZM2446 529a27 25 0 1 1 54 0a27 25 0 1 1 -54 0ZM2464.5 536.5a25.5 23 0 1 1 50.5 0a25.5 23 0 1 1 -50.5 0ZM2489 540a18.5 17 0 1 1 37.5 0a18.5 17 0 1 1 -37.5 0ZM2499.5 553a27 24.5 0 1 1 53.5 0a27 24.5 0 1 1 -53.5 0ZM2518 562a29 27 0 1 1 58.5 0a29 27 0 1 1 -58.5 0ZM2546 568.5a26.5 24.5 0 1 1 53.5 0a26.5 24.5 0 1 1 -53.5 0ZM2570 577.5a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM2601.5 589a19.5 18 0 1 1 39 0a19.5 18 0 1 1 -39 0ZM2613.5 594a23 21.5 0 1 1 46 0a23 21.5 0 1 1 -46 0ZM2643.5 599a17.5 16 0 1 1 35 0a17.5 16 0 1 1 -35 0ZM2661 602a18 16.5 0 1 1 35.5 0a18 16.5 0 1 1 -35.5 0ZM2686.5 602.5a20.5 19 0 1 1 41 0a20.5 19 0 1 1 -41 0ZM2712.5 603.5a20 18.5 0 1 1 40 0a20 18.5 0 1 1 -40 0ZM2746 593a14.5 13 0 1 1 28.5 0a14.5 13 0 1 1 -28.5 0ZM2767 587a21.5 19.5 0 1 1 43 0a21.5 19.5 0 1 1 -43 0ZM2786.5 585a24.5 22.5 0 1 1 49 0a24.5 22.5 0 1 1 -49 0ZM2811.5 579a20.5 19 0 1 1 41 0a20.5 19 0 1 1 -41 0ZM2841.5 566.5a15.5 14.5 0 1 1 31.5 0a15.5 14.5 0 1 1 -31.5 0ZM2851.5 568.5a21 19.5 0 1 1 42 0a21 19.5 0 1 1 -42 0ZM2884 557a15.5 14.5 0 1 1 31.5 0a15.5 14.5 0 1 1 -31.5 0ZM2900 555.5a25 23 0 1 1 50 0a25 23 0 1 1 -50 0ZM2934.5 551.5a18 16.5 0 1 1 36 0a18 16.5 0 1 1 -36 0ZM2943 558a26 24 0 1 1 52.5 0a26 24 0 1 1 -52.5 0ZM2962.5 557a25 23 0 1 1 50.5 0a25 23 0 1 1 -50.5 0ZM2984 556a26 24 0 1 1 52.5 0a26 24 0 1 1 -52.5 0ZM3008 556.5a18.5 17 0 1 1 36.5 0a18.5 17 0 1 1 -36.5 0ZM3020 558.5a29.5 27 0 1 1 59 0a29.5 27 0 1 1 -59 0ZM3052.5 562.5a25.5 23.5 0 1 1 50.5 0a25.5 23.5 0 1 1 -50.5 0ZM3081 563.5a23.5 21.5 0 1 1 46.5 0a23.5 21.5 0 1 1 -46.5 0ZM3102.5 559.5a24.5 22.5 0 1 1 49 0a24.5 22.5 0 1 1 -49 0ZM3129.5 559.5a19.5 18 0 1 1 38.5 0a19.5 18 0 1 1 -38.5 0ZM3153.5 556a20.5 19 0 1 1 41.5 0a20.5 19 0 1 1 -41.5 0ZM3173.5 553a16.5 15.5 0 1 1 33.5 0a16.5 15.5 0 1 1 -33.5 0ZM3178 558.5a29 27 0 1 1 58 0a29 27 0 1 1 -58 0Z" />
            </defs>
            <use href="#phR3" className="ph-n" />
            <use href="#phR3c" className="ph-n" />
            <use href="#phR3" className="ph-j" />
            <use href="#phR3c" className="ph-j" />
            <use href="#phR3" className="ph-lit" />
            <path className="ph-rim" d="M-40 645.5L-28 645L-16 645.5L-4 646L8 647.5L20 648.5L32 650.5L44 652.5L56 654.5L68 657L80 659.5L92 662.5L104 665L116 667.5L128 670.5L140 672.5L152 675L164 677L176 679L188 680.5L200 681.5L212 682.5L224 683L236 683.5L248 683.5L260 683L272 682.5L284 682L296 681L308 680.5L320 679.5L332 678.5L344 677.5L356 676.5L368 676L380 675.5L392 675L404 675L416 675L428 675.5L440 676L452 676.5L464 677.5L476 678L488 679L500 680L512 681L524 682L536 683L548 683.5L560 684L572 684L584 684L596 684L608 683L620 682L632 681L644 679L656 677.5L668 675L680 673L692 670L704 667.5L716 665L728 662L740 659.5L752 657L764 654.5L776 652.5L788 650.5L800 649L812 647.5L824 646.5L836 646L848 645.5L860 646L872 646L884 647L896 648L908 649L920 650.5L932 652L944 653.5L956 655.5L968 657L980 658.5L992 660L1004 661.5L1016 662.5L1028 663L1040 664L1052 664L1064 664.5L1076 664L1088 663.5L1100 662.5L1112 661.5L1124 660L1136 658L1148 655.5L1160 653L1172 650L1184 646.5L1196 642.5L1208 638.5L1220 633.5L1232 628.5L1244 623L1256 617.5L1268 611.5L1280 605L1292 598.5L1304 592L1316 585L1328 578L1340 571L1352 564L1364 557.5L1376 550.5L1388 544L1400 537.5L1412 531.5L1424 526L1436 520.5L1448 515.5L1460 511L1472 506.5L1484 503L1496 499.5L1508 496.5L1520 494L1532 491.5L1544 489.5L1556 488L1568 486.5L1580 485L1592 484L1604 483.5L1616 482.5L1628 482L1640 481.5L1652 481L1664 481L1676 480.5L1688 480.5L1700 480.5L1712 480.5L1724 480L1736 480L1748 480L1760 480L1772 480L1784 480L1796 480L1808 480L1820 480L1832 480L1844 480L1856 480L1868 480L1880 480L1892 480L1904 480L1916 480L1928 480L1940 480L1952 480L1964 480L1976 480L1988 480L2000 480L2012 480L2024 480L2036 480L2048 480L2060 480L2072 480L2084 480L2096 480L2108 480L2120 480L2132 480L2144 480L2156 480.5L2168 480.5L2180 480.5L2192 480.5L2204 481L2216 481L2228 481.5L2240 482L2252 482.5L2264 483L2276 483.5L2288 484.5L2300 485.5L2312 486.5L2324 488L2336 489.5L2348 491L2360 492.5L2372 494.5L2384 497L2396 499.5L2408 502L2420 505L2432 508L2444 511.5L2456 515L2468 518.5L2480 522.5L2492 527L2504 531.5L2516 536L2528 541L2540 546L2552 551.5L2564 556.5L2576 562L2588 567L2600 572L2612 577L2624 581L2636 585L2648 588.5L2660 591L2672 593.5L2684 595L2696 595.5L2708 595.5L2720 595L2732 593.5L2744 591.5L2756 589.5L2768 586.5L2780 583.5L2792 580.5L2804 577L2816 573.5L2828 570L2840 566.5L2852 563L2864 560L2876 557L2888 554.5L2900 552L2912 550L2924 548.5L2936 547.5L2948 546.5L2960 546L2972 545.5L2984 545.5L2996 546L3008 546.5L3020 547L3032 547.5L3044 548.5L3056 549.5L3068 550L3080 550.5L3092 551.5L3104 551.5L3116 552L3128 552L3140 551.5L3152 551L3164 550.5L3176 549.5L3188 548.5L3200 547L3212 546L3224 544.5L3236 543" />
            <g className="ph-lampes-chemin">
              <circle cx="1874" cy="528" r="2.5" fill="#fff0b8" />
              <circle cx="1874" cy="528" r="15" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1811.4" cy="568.8" r="3" fill="#fff0b8" />
              <circle cx="1811.4" cy="568.8" r="16.5" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1748.8" cy="605.6" r="3" fill="#fff0b8" />
              <circle cx="1748.8" cy="605.6" r="18" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1656.2" cy="650.4" r="3.5" fill="#fff0b8" />
              <circle cx="1656.2" cy="650.4" r="19.5" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1573.6" cy="687.2" r="3.5" fill="#fff0b8" />
              <circle cx="1573.6" cy="687.2" r="21" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1481" cy="728" r="4" fill="#fff0b8" />
              <circle cx="1481" cy="728" r="22.5" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1388.4" cy="776.8" r="4" fill="#fff0b8" />
              <circle cx="1388.4" cy="776.8" r="24" fill="url(#phLampe)" opacity=".85" />
              <circle cx="1285.8" cy="833.6" r="4.5" fill="#fff0b8" />
              <circle cx="1285.8" cy="833.6" r="25.5" fill="url(#phLampe)" opacity=".85" />
            </g>
            <g className="ph-hutte" transform="translate(1930 456) scale(.84)">
              <defs>
                <clipPath id="phSoub">
                  <path d="M-426 34 L-490 130 L490 130 L426 34Z" />
                </clipPath>
              </defs>
              <path d="M-426 34 L-490 130 L490 130 L426 34Z" fill="#1a1810" />
              <g clipPath="url(#phSoub)" fill="#3a3626">
                <rect x="-419" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-371" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-323" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-275" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-227" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-179" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-131" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-83" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-35" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="13" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="61" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="109" y="44" width="46" height="18" rx="3" opacity="1" />
                <rect x="157" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="205" y="44" width="46" height="18" rx="3" opacity="1" />
                <rect x="253" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="301" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="349" y="44" width="46" height="18" rx="3" opacity="1" />
                <rect x="397" y="44" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-395" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-347" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-299" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-251" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-203" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-155" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-107" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-59" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-11" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="37" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="85" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="133" y="64" width="46" height="18" rx="3" opacity="1" />
                <rect x="181" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="229" y="64" width="46" height="18" rx="3" opacity="1" />
                <rect x="277" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="325" y="64" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="373" y="64" width="46" height="18" rx="3" opacity="1" />
                <rect x="-419" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-371" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-323" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-275" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-227" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-179" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-131" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-83" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-35" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="13" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="61" y="84" width="46" height="18" rx="3" opacity="1" />
                <rect x="109" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="157" y="84" width="46" height="18" rx="3" opacity="1" />
                <rect x="205" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="253" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="301" y="84" width="46" height="18" rx="3" opacity="1" />
                <rect x="349" y="84" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="397" y="84" width="46" height="18" rx="3" opacity="1" />
                <rect x="-395" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-347" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-299" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-251" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-203" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-155" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-107" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-59" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="-11" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="37" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="85" y="104" width="46" height="18" rx="3" opacity="1" />
                <rect x="133" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="181" y="104" width="46" height="18" rx="3" opacity="1" />
                <rect x="229" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="277" y="104" width="46" height="18" rx="3" opacity="0.5" />
                <rect x="325" y="104" width="46" height="18" rx="3" opacity="1" />
                <rect x="373" y="104" width="46" height="18" rx="3" opacity="0.5" />
              </g>
              <ellipse cx="0" cy="30" rx="436" ry="54" fill="#1a0f0a" />
              <path d="M-436 18 A436 54 0 0 0 436 18 L436 36 A436 54 0 0 1 -436 36Z" fill="#2c1a10" />
              <ellipse cx="0" cy="14" rx="420" ry="44" fill="#6b4126" />
              <ellipse cx="0" cy="14" rx="420" ry="44" fill="url(#phSol)" />
              <g>
                <ellipse cx="0" cy="14" rx="60" ry="6.285714285714286" fill="none" stroke="#3c2312" strokeOpacity=".55" strokeWidth="1.2" />
                <ellipse cx="0" cy="14" rx="120" ry="12.571428571428571" fill="none" stroke="#3c2312" strokeOpacity=".55" strokeWidth="1.2" />
                <ellipse cx="0" cy="14" rx="180" ry="18.857142857142858" fill="none" stroke="#3c2312" strokeOpacity=".55" strokeWidth="1.2" />
                <ellipse cx="0" cy="14" rx="240" ry="25.142857142857142" fill="none" stroke="#3c2312" strokeOpacity=".55" strokeWidth="1.2" />
                <ellipse cx="0" cy="14" rx="300" ry="31.428571428571427" fill="none" stroke="#3c2312" strokeOpacity=".55" strokeWidth="1.2" />
                <ellipse cx="0" cy="14" rx="360" ry="37.714285714285715" fill="none" stroke="#3c2312" strokeOpacity=".55" strokeWidth="1.2" />
              </g>
              <g className="ph-hutte-fond">
                <rect x="-339" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="-283" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="-227" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="-171" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="-115" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="-59" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="-3" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="53" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="109" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="165" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="221" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="277" y="-144" width="6" height="136" fill="#24150d" />
                <rect x="333" y="-144" width="6" height="136" fill="#24150d" />
              </g>
              <path d="M-370 -128 Q0 -110 370 -128 L370 -6 Q0 22 -370 -6Z" fill="url(#phInt)" className="ph-int" />
              <ellipse cx="0" cy="-4" rx="132" ry="17" fill="#2a160c" />
              <ellipse cx="0" cy="-8" rx="104" ry="12" fill="#ff8a2a" className="ph-feu" />
              <ellipse cx="0" cy="-10" rx="44" ry="5" fill="#fff0b8" className="ph-feu" />
              <g fill="#24130b">
                <rect x="-300" y="-40" width="92" height="30" rx="8" />
                <rect x="-186" y="-30" width="64" height="22" rx="7" />
                <rect x="146" y="-32" width="70" height="24" rx="7" />
                <rect x="238" y="-46" width="68" height="36" rx="6" />
                <path d="M-340 -118 Q-300 -70 -250 -118" fill="none" stroke="#24130b" strokeWidth="4" />
                <path d="M250 -120 Q290 -78 332 -120" fill="none" stroke="#24130b" strokeWidth="4" />
              </g>
              <g className="ph-lampe">
                <circle cx="-312" cy="-104" r="26" fill="url(#phLampe)" />
                <circle cx="-312" cy="-104" r="5" fill="#fff6cf" />
                <line x1="-312" y1="-126" x2="-312" y2="-109" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="-236" cy="-96" r="26" fill="url(#phLampe)" />
                <circle cx="-236" cy="-96" r="5" fill="#fff6cf" />
                <line x1="-236" y1="-126" x2="-236" y2="-101" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="-160" cy="-112" r="26" fill="url(#phLampe)" />
                <circle cx="-160" cy="-112" r="5" fill="#fff6cf" />
                <line x1="-160" y1="-126" x2="-160" y2="-117" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="-84" cy="-100" r="26" fill="url(#phLampe)" />
                <circle cx="-84" cy="-100" r="5" fill="#fff6cf" />
                <line x1="-84" y1="-126" x2="-84" y2="-105" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="0" cy="-110" r="26" fill="url(#phLampe)" />
                <circle cx="0" cy="-110" r="5" fill="#fff6cf" />
                <line x1="0" y1="-126" x2="0" y2="-115" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="84" cy="-102" r="26" fill="url(#phLampe)" />
                <circle cx="84" cy="-102" r="5" fill="#fff6cf" />
                <line x1="84" y1="-126" x2="84" y2="-107" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="160" cy="-112" r="26" fill="url(#phLampe)" />
                <circle cx="160" cy="-112" r="5" fill="#fff6cf" />
                <line x1="160" y1="-126" x2="160" y2="-117" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="236" cy="-98" r="26" fill="url(#phLampe)" />
                <circle cx="236" cy="-98" r="5" fill="#fff6cf" />
                <line x1="236" y1="-126" x2="236" y2="-103" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g className="ph-lampe">
                <circle cx="312" cy="-106" r="26" fill="url(#phLampe)" />
                <circle cx="312" cy="-106" r="5" fill="#fff6cf" />
                <line x1="312" y1="-126" x2="312" y2="-111" stroke="#24130b" strokeWidth="1.2" />
              </g>
              <g>
                <rect x="-368" y="-123" width="8" height="146" fill="#2a170d" />
                <rect x="-368" y="-123" width="2.4" height="146" fill="#a86a3a" opacity=".55" />
                <rect x="-316" y="-113" width="8" height="145.5" fill="#2a170d" />
                <rect x="-316" y="-113" width="2.4" height="145.5" fill="#a86a3a" opacity=".55" />
                <rect x="-264" y="-107" width="8" height="145" fill="#2a170d" />
                <rect x="-264" y="-107" width="2.4" height="145" fill="#a86a3a" opacity=".55" />
                <rect x="-212" y="-102.5" width="8" height="144.5" fill="#2a170d" />
                <rect x="-212" y="-102.5" width="2.4" height="144.5" fill="#a86a3a" opacity=".55" />
                <rect x="-160" y="-99.5" width="8" height="144.5" fill="#2a170d" />
                <rect x="-160" y="-99.5" width="2.4" height="144.5" fill="#a86a3a" opacity=".55" />
                <rect x="-108" y="-97.5" width="8" height="144" fill="#2a170d" />
                <rect x="-108" y="-97.5" width="2.4" height="144" fill="#a86a3a" opacity=".55" />
                <rect x="-56" y="-96.5" width="8" height="144" fill="#2a170d" />
                <rect x="-56" y="-96.5" width="2.4" height="144" fill="#a86a3a" opacity=".55" />
                <rect x="-4" y="-96" width="8" height="144" fill="#2a170d" />
                <rect x="-4" y="-96" width="2.4" height="144" fill="#a86a3a" opacity=".55" />
                <rect x="48" y="-96.5" width="8" height="144" fill="#2a170d" />
                <rect x="48" y="-96.5" width="2.4" height="144" fill="#a86a3a" opacity=".55" />
                <rect x="100" y="-97.5" width="8" height="144" fill="#2a170d" />
                <rect x="100" y="-97.5" width="2.4" height="144" fill="#a86a3a" opacity=".55" />
                <rect x="152" y="-99.5" width="8" height="144.5" fill="#2a170d" />
                <rect x="152" y="-99.5" width="2.4" height="144.5" fill="#a86a3a" opacity=".55" />
                <rect x="204" y="-102.5" width="8" height="144.5" fill="#2a170d" />
                <rect x="204" y="-102.5" width="2.4" height="144.5" fill="#a86a3a" opacity=".55" />
                <rect x="256" y="-107" width="8" height="145" fill="#2a170d" />
                <rect x="256" y="-107" width="2.4" height="145" fill="#a86a3a" opacity=".55" />
                <rect x="308" y="-113" width="8" height="145.5" fill="#2a170d" />
                <rect x="308" y="-113" width="2.4" height="145.5" fill="#a86a3a" opacity=".55" />
                <rect x="360" y="-123" width="8" height="146" fill="#2a170d" />
                <rect x="360" y="-123" width="2.4" height="146" fill="#a86a3a" opacity=".55" />
              </g>
              <path d="M-410 23.5V-6.5M-388 31V1M-366 35.5V5.5M-344 39V9M-322 42V12M-300 45V15M-278 47V17M-256 49V19M-234 50.5V20.5M-212 52V22M-190 53V23M-168 54.5V24.5M-146 55.5V25.5M-124 56V26M-102 56.5V26.5M-80 57V27M-58 57.5V27.5M-36 58V28M-14 58V28M8 58V28M30 58V28M52 57.5V27.5M74 57.5V27.5M96 57V27M118 56V26M140 55.5V25.5M162 54.5V24.5M184 53.5V23.5M206 52.5V22.5M228 51V21M250 49.5V19.5M272 47.5V17.5M294 45.5V15.5M316 43V13M338 40V10M360 36.5V6.5M382 32.5V2.5M404 26V-4" stroke="#1d0f08" strokeWidth="2" fill="none" />
              <path d="M-420 -16L-400 -2.5L-380 2.5L-360 6.5L-340 10L-320 12.5L-300 15L-280 17L-260 18.5L-240 20L-220 21.5L-200 22.5L-180 24L-160 24.5L-140 25.5L-120 26L-100 26.5L-80 27L-60 27.5L-40 28L-20 28L0 28L20 28L40 28L60 27.5L80 27L100 26.5L120 26L140 25.5L160 24.5L180 24L200 22.5L220 21.5L240 20L260 18.5L280 17L300 15L320 12.5L340 10L360 6.5L380 2.5L400 -2.5L420 -16" stroke="#a86a3a" strokeWidth="3" fill="none" strokeOpacity=".8" />
              <defs>
                <clipPath id="phToitC">
                  <path d="M-428 -142 Q-190 -210 -5 -392 L5 -392 Q190 -210 428 -142 A428 52 0 0 1 -428 -142Z" />
                </clipPath>
              </defs>
              <path d="M-428 -142 Q-190 -210 -5 -392 L5 -392 Q190 -210 428 -142 A428 52 0 0 1 -428 -142Z" fill="url(#phToit)" />
              <g clipPath="url(#phToitC)">
                <path d="M0 -390Q-210 -286 -420 -136M0 -390Q-203.5 -283 -406.5 -130M0 -390Q-196.5 -280.5 -393.5 -125.5M0 -390Q-190 -279 -380 -122M0 -390Q-183.5 -277.5 -366.5 -119M0 -390Q-176.5 -276.5 -353.5 -116.5M0 -390Q-170 -275 -340 -114.5M0 -390Q-163.5 -274 -326.5 -112.5M0 -390Q-156.5 -273.5 -313.5 -110.5M0 -390Q-150 -272.5 -300 -109M0 -390Q-143.5 -271.5 -286.5 -107.5M0 -390Q-136.5 -271 -273.5 -106M0 -390Q-130 -270.5 -260 -104.5M0 -390Q-123.5 -270 -246.5 -103.5M0 -390Q-116.5 -269 -233.5 -102.5M0 -390Q-110 -268.5 -220 -101.5M0 -390Q-103.5 -268 -206.5 -100.5M0 -390Q-96.5 -268 -193.5 -99.5M0 -390Q-90 -267.5 -180 -99M0 -390Q-83.5 -267 -166.5 -98M0 -390Q-76.5 -266.5 -153.5 -97.5M0 -390Q-70 -266.5 -140 -97M0 -390Q-63.5 -266 -126.5 -96.5M0 -390Q-56.5 -266 -113.5 -96M0 -390Q-50 -265.5 -100 -95.5M0 -390Q-43.5 -265.5 -86.5 -95M0 -390Q-36.5 -265.5 -73.5 -95M0 -390Q-30 -265.5 -60 -94.5M0 -390Q-23.5 -265 -46.5 -94.5M0 -390Q-16.5 -265 -33.5 -94M0 -390Q-10 -265 -20 -94M0 -390Q-3.5 -265 -6.5 -94M0 -390Q3.5 -265 6.5 -94M0 -390Q10 -265 20 -94M0 -390Q16.5 -265 33.5 -94M0 -390Q23.5 -265 46.5 -94.5M0 -390Q30 -265.5 60 -94.5M0 -390Q36.5 -265.5 73.5 -95M0 -390Q43.5 -265.5 86.5 -95M0 -390Q50 -265.5 100 -95.5M0 -390Q56.5 -266 113.5 -96M0 -390Q63.5 -266 126.5 -96.5M0 -390Q70 -266.5 140 -97M0 -390Q76.5 -266.5 153.5 -97.5M0 -390Q83.5 -267 166.5 -98M0 -390Q90 -267.5 180 -99M0 -390Q96.5 -268 193.5 -99.5M0 -390Q103.5 -268 206.5 -100.5M0 -390Q110 -268.5 220 -101.5M0 -390Q116.5 -269 233.5 -102.5M0 -390Q123.5 -270 246.5 -103.5M0 -390Q130 -270.5 260 -104.5M0 -390Q136.5 -271 273.5 -106M0 -390Q143.5 -271.5 286.5 -107.5M0 -390Q150 -272.5 300 -109M0 -390Q156.5 -273.5 313.5 -110.5M0 -390Q163.5 -274 326.5 -112.5M0 -390Q170 -275 340 -114.5M0 -390Q176.5 -276.5 353.5 -116.5M0 -390Q183.5 -277.5 366.5 -119M0 -390Q190 -279 380 -122M0 -390Q196.5 -280.5 393.5 -125.5M0 -390Q203.5 -283 406.5 -130M0 -390Q210 -286 420 -136" fill="none" stroke="#1a0f0a" strokeOpacity=".5" strokeWidth="1.6" />
                <path d="M0 -390Q-210 -286 -420 -136M0 -390Q-190 -279 -380 -122M0 -390Q-170 -275 -340 -114.5M0 -390Q-150 -272.5 -300 -109M0 -390Q-130 -270.5 -260 -104.5M0 -390Q-110 -268.5 -220 -101.5M0 -390Q-90 -267.5 -180 -99M0 -390Q-70 -266.5 -140 -97M0 -390Q-50 -265.5 -100 -95.5M0 -390Q-30 -265.5 -60 -94.5M0 -390Q-10 -265 -20 -94M0 -390Q10 -265 20 -94M0 -390Q30 -265.5 60 -94.5M0 -390Q50 -265.5 100 -95.5M0 -390Q70 -266.5 140 -97M0 -390Q90 -267.5 180 -99M0 -390Q110 -268.5 220 -101.5M0 -390Q130 -270.5 260 -104.5M0 -390Q150 -272.5 300 -109M0 -390Q170 -275 340 -114.5M0 -390Q190 -279 380 -122M0 -390Q210 -286 420 -136" fill="none" stroke="#d89a58" strokeOpacity=".34" strokeWidth="1" />
              </g>
              <path d="M-428 -142 Q-190 -210 -5 -392 L5 -392 Q190 -210 428 -142 A428 52 0 0 1 -428 -142Z" fill="url(#phOmbreToit)" />
              <path className="ph-toit-j" d="M-428 -142 Q-190 -210 -5 -392 L5 -392 Q190 -210 428 -142 A428 52 0 0 1 -428 -142Z" fill="#ffc47a" />
              <path d="M-428 -142L-428 -142L-422 -133L-416 -130L-410 -121L-404 -125L-398 -116L-392 -121L-386 -112L-380 -118L-374 -109L-368 -115.5L-362 -106.5L-356 -113L-350 -104L-344 -111L-338 -102L-332 -109L-326 -100L-320 -107.5L-314 -98.5L-308 -106L-302 -97L-296 -104.5L-290 -95.5L-284 -103L-278 -94L-272 -102L-266 -93L-260 -100.5L-254 -91.5L-248 -99.5L-242 -90.5L-236 -98.5L-230 -89.5L-224 -97.5L-218 -88.5L-212 -97L-206 -88L-200 -96L-194 -87L-188 -95.5L-182 -86.5L-176 -94.5L-170 -85.5L-164 -94L-158 -85L-152 -93.5L-146 -84.5L-140 -93L-134 -84L-128 -92.5L-122 -83.5L-116 -92L-110 -83L-104 -91.5L-98 -82.5L-92 -91L-86 -82L-80 -91L-74 -82L-68 -90.5L-62 -81.5L-56 -90.5L-50 -81.5L-44 -90.5L-38 -81.5L-32 -90L-26 -81L-20 -90L-14 -81L-8 -90L-2 -81L4 -90L10 -81L16 -90L22 -81L28 -90L34 -81L40 -90L46 -81L52 -90.5L58 -81.5L64 -90.5L70 -81.5L76 -91L82 -82L88 -91L94 -82L100 -91.5L106 -82.5L112 -92L118 -83L124 -92L130 -83L136 -92.5L142 -83.5L148 -93L154 -84L160 -94L166 -85L172 -94.5L178 -85.5L184 -95L190 -86L196 -96L202 -87L208 -96.5L214 -87.5L220 -97.5L226 -88.5L232 -98.5L238 -89.5L244 -99.5L250 -90.5L256 -100.5L262 -91.5L268 -101.5L274 -92.5L280 -102.5L286 -93.5L292 -104L298 -95L304 -105.5L310 -96.5L316 -107L322 -98L328 -108.5L334 -99.5L340 -110.5L346 -101.5L352 -112.5L358 -103.5L364 -114.5L370 -105.5L376 -117L382 -108L388 -120L394 -111L400 -123.5L406 -114.5L412 -128L418 -119L424 -135L430 -126L428 -142Z" fill="#2a1a10" />
              <path className="ph-toit-lit" d="M-428 -142 Q-190 -210 -5 -392 L-5 -302 Q-150 -180 -340 -110Z" fill="url(#phLit)" />
              <path className="ph-rim2" d="M-428 -142 Q-190 -210 -5 -392" fill="none" strokeWidth="3" />
              <line x1="0" y1="-390" x2="0" y2="-438" stroke="#2a170d" strokeWidth="4" />
              <circle cx="0" cy="-414" r="6" fill="#a86a3a" />
              <path className="ph-flamme" d="M0 -466C12 -450 14 -440 0 -434C-14 -440 -12 -450 0 -466Z" fill="#ffcd02" />
            </g>
            <defs>
              <path id="phBush" d="M1303 584a27 24 0 1 1 54 0a27 24 0 1 1 -54 0ZM1331 591a33.5 30 0 1 1 67 0a33.5 30 0 1 1 -67 0ZM1360 583a34 30.5 0 1 1 67.5 0a34 30.5 0 1 1 -67.5 0ZM1410.5 591.5a20 18 0 1 1 40.5 0a20 18 0 1 1 -40.5 0ZM1422.5 583a41.5 37.5 0 1 1 83.5 0a41.5 37.5 0 1 1 -83.5 0ZM1469 588a30.5 27.5 0 1 1 61 0a30.5 27.5 0 1 1 -61 0ZM1503.5 595a30 27 0 1 1 59.5 0a30 27 0 1 1 -59.5 0ZM1528 580a43 38.5 0 1 1 85.5 0a43 38.5 0 1 1 -85.5 0ZM1588 584.5a21.5 19 0 1 1 42.5 0a21.5 19 0 1 1 -42.5 0ZM1600 593a37.5 34 0 1 1 75 0a37.5 34 0 1 1 -75 0ZM1639 595.5a35.5 32 0 1 1 70.5 0a35.5 32 0 1 1 -70.5 0ZM1687 589.5a22 19.5 0 1 1 43.5 0a22 19.5 0 1 1 -43.5 0ZM1711 587.5a34.5 31 0 1 1 69.5 0a34.5 31 0 1 1 -69.5 0ZM1732 590a42 38 0 1 1 84 0a42 38 0 1 1 -84 0ZM1772 590.5a38 34 0 1 1 75.5 0a38 34 0 1 1 -75.5 0ZM1822.5 590.5a22.5 20 0 1 1 45 0a22.5 20 0 1 1 -45 0ZM1854 592.5a26 23.5 0 1 1 52 0a26 23.5 0 1 1 -52 0ZM1891.5 592.5a29.5 26.5 0 1 1 59 0a29.5 26.5 0 1 1 -59 0ZM1935 584.5a22 20 0 1 1 44 0a22 20 0 1 1 -44 0ZM1950.5 589a44.5 40.5 0 1 1 89.5 0a44.5 40.5 0 1 1 -89.5 0ZM1978 594a45.5 41 0 1 1 91 0a45.5 41 0 1 1 -91 0ZM2020.5 587.5a31 28 0 1 1 61.5 0a31 28 0 1 1 -61.5 0ZM2066.5 587.5a26 23.5 0 1 1 52.5 0a26 23.5 0 1 1 -52.5 0ZM2091 591.5a40.5 36.5 0 1 1 81 0a40.5 36.5 0 1 1 -81 0ZM2134.5 588.5a31.5 28.5 0 1 1 63.5 0a31.5 28.5 0 1 1 -63.5 0ZM2173 592.5a33.5 30 0 1 1 66.5 0a33.5 30 0 1 1 -66.5 0ZM2201.5 591a33 30 0 1 1 66.5 0a33 30 0 1 1 -66.5 0ZM2234 581.5a35 31.5 0 1 1 70.5 0a35 31.5 0 1 1 -70.5 0ZM2288 581.5a21 19 0 1 1 42.5 0a21 19 0 1 1 -42.5 0ZM2318.5 594a28.5 25.5 0 1 1 57 0a28.5 25.5 0 1 1 -57 0ZM2350 584.5a33 29.5 0 1 1 66 0a33 29.5 0 1 1 -66 0ZM2382 587.5a43 38.5 0 1 1 86 0a43 38.5 0 1 1 -86 0ZM2433 585.5a33.5 30 0 1 1 67 0a33.5 30 0 1 1 -67 0ZM2474 587.5a31.5 28 0 1 1 62.5 0a31.5 28 0 1 1 -62.5 0Z" />
            </defs>
            <use href="#phBush" className="ph-n" />
            <use href="#phBush" className="ph-j" />
            <g className="ph-br ph-br-f">
              <ellipse cx="157" cy="735.5" rx="426.5" ry="52.5" />
              <ellipse cx="616" cy="726.5" rx="581" ry="72" />
              <ellipse cx="799.5" cy="732.5" rx="393.5" ry="54" />
              <ellipse cx="1355.5" cy="747.5" rx="591.5" ry="70.5" />
              <ellipse cx="1686" cy="756" rx="631" ry="51" />
              <ellipse cx="1952.5" cy="738" rx="573.5" ry="51" />
              <ellipse cx="2135.5" cy="749" rx="448.5" ry="68" />
              <ellipse cx="2599.5" cy="752.5" rx="556.5" ry="63.5" />
              <ellipse cx="2932.5" cy="737" rx="497.5" ry="46.5" />
              <ellipse cx="3238" cy="759.5" rx="515" ry="63.5" />
              <ellipse cx="3555" cy="755" rx="468" ry="65" />
            </g>
            <g className="ph-br ph-br-c">
              <ellipse cx="157" cy="735.5" rx="426.5" ry="52.5" />
              <ellipse cx="616" cy="726.5" rx="581" ry="72" />
              <ellipse cx="799.5" cy="732.5" rx="393.5" ry="54" />
              <ellipse cx="1355.5" cy="747.5" rx="591.5" ry="70.5" />
              <ellipse cx="1686" cy="756" rx="631" ry="51" />
              <ellipse cx="1952.5" cy="738" rx="573.5" ry="51" />
              <ellipse cx="2135.5" cy="749" rx="448.5" ry="68" />
              <ellipse cx="2599.5" cy="752.5" rx="556.5" ry="63.5" />
              <ellipse cx="2932.5" cy="737" rx="497.5" ry="46.5" />
              <ellipse cx="3238" cy="759.5" rx="515" ry="63.5" />
              <ellipse cx="3555" cy="755" rx="468" ry="65" />
            </g>
          </svg>
          <svg className="ph-c ph-r4" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <path id="phR4" d="M-40 900L-40 625.5L-28 618.5L-16 611.5L-4 605.5L8 599.5L20 594.5L32 590.5L44 586.5L56 583.5L68 581.5L80 579.5L92 578.5L104 578L116 578L128 578.5L140 579L152 579.5L164 580L176 581L188 581.5L200 582L212 582L224 582L236 582L248 581.5L260 581L272 580.5L284 579.5L296 578.5L308 578L320 577L332 576.5L344 576L356 576L368 576.5L380 577L392 577.5L404 579L416 580.5L428 582.5L440 584.5L452 587L464 589.5L476 592L488 594.5L500 597.5L512 600L524 602.5L536 604.5L548 607L560 609L572 610.5L584 612.5L596 614L608 615.5L620 617L632 618.5L644 620L656 622L668 624L680 626.5L692 629.5L704 632.5L716 636L728 640L740 644.5L752 649L764 654.5L776 659.5L788 665.5L800 671L812 676.5L824 682.5L836 688L848 693L860 698L872 703L884 707L896 711L908 714.5L920 717.5L932 720L944 722L956 724L968 725.5L980 727L992 728L1004 729.5L1016 730.5L1028 732L1040 734L1052 736L1064 738L1076 740.5L1088 743.5L1100 746.5L1112 750L1124 753.5L1136 757L1148 761L1160 764.5L1172 768.5L1184 772L1196 775L1208 778L1220 780.5L1232 782.5L1244 784L1256 785L1268 785.5L1280 785.5L1292 785L1304 784.5L1316 783L1328 781.5L1340 780L1352 778.5L1364 776.5L1376 775L1388 773L1400 772L1412 770.5L1424 769.5L1436 769L1448 768L1460 768L1472 768L1484 768L1496 768L1508 768L1520 768.5L1532 768.5L1544 768L1556 767.5L1568 767L1580 766L1592 764.5L1604 762.5L1616 760.5L1628 758L1640 755.5L1652 752.5L1664 749.5L1676 746.5L1688 743.5L1700 740.5L1712 738L1724 735.5L1736 733.5L1748 731.5L1760 730.5L1772 729.5L1784 729.5L1796 729.5L1808 730L1820 731L1832 732.5L1844 734L1856 736L1868 737.5L1880 739.5L1892 741.5L1904 743L1916 744.5L1928 745.5L1940 746.5L1952 746.5L1964 746.5L1976 746.5L1988 745.5L2000 744.5L2012 743.5L2024 742L2036 740.5L2048 738.5L2060 737L2072 735L2084 733.5L2096 732L2108 731L2120 729.5L2132 729L2144 728L2156 727.5L2168 727L2180 726L2192 725.5L2204 725L2216 724L2228 722.5L2240 721L2252 719L2264 716L2276 713L2288 709.5L2300 705L2312 700L2324 694.5L2336 688.5L2348 682L2360 675.5L2372 668.5L2384 661L2396 653.5L2408 646.5L2420 639L2432 632L2444 625.5L2456 619L2468 613L2480 607.5L2492 602.5L2504 598L2516 594L2528 590.5L2540 587L2552 584L2564 581.5L2576 579L2588 576.5L2600 574.5L2612 572.5L2624 570.5L2636 568L2648 566L2660 564L2672 561.5L2684 559.5L2696 557L2708 555L2720 553L2732 551.5L2744 549.5L2756 548.5L2768 547.5L2780 547L2792 547L2804 547.5L2816 548L2828 549.5L2840 551L2852 553L2864 555L2876 557.5L2888 560L2900 563L2912 565.5L2924 568L2936 570L2948 572L2960 573.5L2972 574.5L2984 575.5L2996 576L3008 576L3020 576L3032 575.5L3044 574.5L3056 574L3068 573L3080 572.5L3092 572L3104 572L3116 572L3128 573L3140 574L3152 576L3164 579L3176 582L3188 586L3200 591L3212 596L3224 602L3236 608L3236 900Z" />
              <path id="phR4c" d="M-56 627.5a26 24 0 1 1 52 0a26 24 0 1 1 -52 0ZM-52.5 621.5a41.5 38 0 1 1 82.5 0a41.5 38 0 1 1 -82.5 0ZM-27 614a33.5 31 0 1 1 67.5 0a33.5 31 0 1 1 -67.5 0ZM-7.5 605.5a31.5 29 0 1 1 63 0a31.5 29 0 1 1 -63 0ZM1.5 599a40.5 37 0 1 1 81 0a40.5 37 0 1 1 -81 0ZM21 597.5a41.5 38 0 1 1 83 0a41.5 38 0 1 1 -83 0ZM60.5 591a25.5 23.5 0 1 1 51.5 0a25.5 23.5 0 1 1 -51.5 0ZM81.5 587a23 21 0 1 1 45.5 0a23 21 0 1 1 -45.5 0ZM84.5 593.5a41.5 38 0 1 1 82.5 0a41.5 38 0 1 1 -82.5 0ZM106.5 591a42 39 0 1 1 84.5 0a42 39 0 1 1 -84.5 0ZM131.5 590.5a37.5 34.5 0 1 1 75 0a37.5 34.5 0 1 1 -75 0ZM155.5 589a29.5 27 0 1 1 58.5 0a29.5 27 0 1 1 -58.5 0ZM158.5 594a41 38 0 1 1 82 0a41 38 0 1 1 -82 0ZM191.5 592a29.5 27 0 1 1 59 0a29.5 27 0 1 1 -59 0ZM219 588.5a21.5 20 0 1 1 43 0a21.5 20 0 1 1 -43 0ZM231.5 588.5a23 21.5 0 1 1 46.5 0a23 21.5 0 1 1 -46.5 0ZM256.5 587a23 21 0 1 1 46 0a23 21 0 1 1 -46 0ZM266.5 590a33 30 0 1 1 65.5 0a33 30 0 1 1 -65.5 0ZM291.5 584.5a25 23 0 1 1 49.5 0a25 23 0 1 1 -49.5 0ZM311 583a22.5 21 0 1 1 45.5 0a22.5 21 0 1 1 -45.5 0ZM324.5 586a32.5 29.5 0 1 1 64.5 0a32.5 29.5 0 1 1 -64.5 0ZM338.5 586a34 31 0 1 1 68 0a34 31 0 1 1 -68 0ZM372 587a26.5 24.5 0 1 1 52.5 0a26.5 24.5 0 1 1 -52.5 0ZM395 588.5a26.5 24.5 0 1 1 53 0a26.5 24.5 0 1 1 -53 0ZM403.5 598a42.5 39.5 0 1 1 85.5 0a42.5 39.5 0 1 1 -85.5 0ZM428 599.5a34.5 31.5 0 1 1 69 0a34.5 31.5 0 1 1 -69 0ZM459 601a23.5 22 0 1 1 47.5 0a23.5 22 0 1 1 -47.5 0ZM474.5 606a22.5 20.5 0 1 1 45 0a22.5 20.5 0 1 1 -45 0ZM471.5 614.5a41.5 38 0 1 1 83 0a41.5 38 0 1 1 -83 0ZM488.5 615.5a42 38.5 0 1 1 83.5 0a42 38.5 0 1 1 -83.5 0ZM529 617a26.5 24 0 1 1 52.5 0a26.5 24 0 1 1 -52.5 0ZM537.5 622.5a41.5 38 0 1 1 82.5 0a41.5 38 0 1 1 -82.5 0ZM557 627a39.5 36.5 0 1 1 79 0a39.5 36.5 0 1 1 -79 0ZM582 630.5a35 32.5 0 1 1 70.5 0a35 32.5 0 1 1 -70.5 0ZM617.5 630.5a23.5 21.5 0 1 1 47 0a23.5 21.5 0 1 1 -47 0ZM621 636a38.5 35.5 0 1 1 77.5 0a38.5 35.5 0 1 1 -77.5 0ZM645 633a29.5 27 0 1 1 59 0a29.5 27 0 1 1 -59 0ZM676.5 639a21.5 19.5 0 1 1 42.5 0a21.5 19.5 0 1 1 -42.5 0ZM698 645a25.5 23.5 0 1 1 51 0a25.5 23.5 0 1 1 -51 0ZM717.5 656a24.5 22.5 0 1 1 49 0a24.5 22.5 0 1 1 -49 0ZM723.5 667a41.5 38 0 1 1 83 0a41.5 38 0 1 1 -83 0ZM754 675.5a36.5 33.5 0 1 1 72.5 0a36.5 33.5 0 1 1 -72.5 0ZM765.5 686.5a42.5 39 0 1 1 85.5 0a42.5 39 0 1 1 -85.5 0ZM782 694a41.5 38 0 1 1 83 0a41.5 38 0 1 1 -83 0ZM827 700.5a21 19 0 1 1 42 0a21 19 0 1 1 -42 0ZM841 707.5a23 21.5 0 1 1 46.5 0a23 21.5 0 1 1 -46.5 0ZM847.5 723a41 37.5 0 1 1 82 0a41 37.5 0 1 1 -82 0ZM870 728a36 33 0 1 1 72 0a36 33 0 1 1 -72 0ZM901 728.5a24 22 0 1 1 48 0a24 22 0 1 1 -48 0ZM920.5 736a29.5 27.5 0 1 1 59.5 0a29.5 27.5 0 1 1 -59.5 0ZM929.5 735.5a38.5 35.5 0 1 1 77 0a38.5 35.5 0 1 1 -77 0ZM957 736.5a33.5 30.5 0 1 1 67 0a33.5 30.5 0 1 1 -67 0ZM972 744.5a37 34 0 1 1 74.5 0a37 34 0 1 1 -74.5 0ZM1009 742a20 18.5 0 1 1 40.5 0a20 18.5 0 1 1 -40.5 0ZM1016.5 745a33.5 31 0 1 1 67.5 0a33.5 31 0 1 1 -67.5 0ZM1051 747.5a22 20 0 1 1 43.5 0a22 20 0 1 1 -43.5 0ZM1063.5 752.5a25 23 0 1 1 50.5 0a25 23 0 1 1 -50.5 0ZM1089 757a23 21 0 1 1 45.5 0a23 21 0 1 1 -45.5 0ZM1092.5 767.5a39 35.5 0 1 1 77.5 0a39 35.5 0 1 1 -77.5 0ZM1110 775.5a38 35 0 1 1 76.5 0a38 35 0 1 1 -76.5 0ZM1146 776a25 23 0 1 1 50.5 0a25 23 0 1 1 -50.5 0ZM1151 781.5a35.5 33 0 1 1 71.5 0a35.5 33 0 1 1 -71.5 0ZM1170.5 793.5a38.5 35.5 0 1 1 77.5 0a38.5 35.5 0 1 1 -77.5 0ZM1208.5 793a21 19.5 0 1 1 42.5 0a21 19.5 0 1 1 -42.5 0ZM1228 792.5a20.5 18.5 0 1 1 40.5 0a20.5 18.5 0 1 1 -40.5 0ZM1221 798.5a43 39.5 0 1 1 86 0a43 39.5 0 1 1 -86 0ZM1245.5 799a42.5 39 0 1 1 85 0a42.5 39 0 1 1 -85 0ZM1282 792.5a30.5 28 0 1 1 61 0a30.5 28 0 1 1 -61 0ZM1315.5 791.5a21.5 19.5 0 1 1 43 0a21.5 19.5 0 1 1 -43 0ZM1318.5 789.5a34 31 0 1 1 68 0a34 31 0 1 1 -68 0ZM1330.5 790a38 35 0 1 1 76 0a38 35 0 1 1 -76 0ZM1368 783a24.5 22.5 0 1 1 49 0a24.5 22.5 0 1 1 -49 0ZM1385 783a28 26 0 1 1 56.5 0a28 26 0 1 1 -56.5 0ZM1410 778.5a22.5 21 0 1 1 45.5 0a22.5 21 0 1 1 -45.5 0ZM1433 779.5a22.5 20.5 0 1 1 45 0a22.5 20.5 0 1 1 -45 0ZM1452 776.5a24.5 22.5 0 1 1 49.5 0a24.5 22.5 0 1 1 -49.5 0ZM1473.5 776a24 22 0 1 1 47.5 0a24 22 0 1 1 -47.5 0ZM1494.5 775.5a28 26 0 1 1 56 0a28 26 0 1 1 -56 0ZM1511 781.5a34.5 31.5 0 1 1 68.5 0a34.5 31.5 0 1 1 -68.5 0ZM1527.5 777.5a39 35.5 0 1 1 77.5 0a39 35.5 0 1 1 -77.5 0ZM1569 772.5a23 21.5 0 1 1 46.5 0a23 21.5 0 1 1 -46.5 0ZM1589 767.5a20.5 19 0 1 1 41 0a20.5 19 0 1 1 -41 0ZM1602 767a32 29.5 0 1 1 64 0a32 29.5 0 1 1 -64 0ZM1619 764.5a31.5 29 0 1 1 63 0a31.5 29 0 1 1 -63 0ZM1644.5 760a27 24.5 0 1 1 54 0a27 24.5 0 1 1 -54 0ZM1664.5 749.5a21 19.5 0 1 1 42 0a21 19.5 0 1 1 -42 0ZM1671.5 751a35.5 32.5 0 1 1 70.5 0a35.5 32.5 0 1 1 -70.5 0ZM1701.5 744a21 19.5 0 1 1 42 0a21 19.5 0 1 1 -42 0ZM1703.5 743a34.5 31.5 0 1 1 68.5 0a34.5 31.5 0 1 1 -68.5 0ZM1714.5 742a39 36 0 1 1 78.5 0a39 36 0 1 1 -78.5 0ZM1746.5 738a31.5 29 0 1 1 63.5 0a31.5 29 0 1 1 -63.5 0ZM1767 741a29 26.5 0 1 1 58 0a29 26.5 0 1 1 -58 0ZM1788 743a28.5 26 0 1 1 56.5 0a28.5 26 0 1 1 -56.5 0ZM1812 739a21 19 0 1 1 41.5 0a21 19 0 1 1 -41.5 0ZM1830.5 744a22 20 0 1 1 44 0a22 20 0 1 1 -44 0ZM1827.5 751a42.5 39.5 0 1 1 85.5 0a42.5 39.5 0 1 1 -85.5 0ZM1861.5 748a23.5 21.5 0 1 1 47 0a23.5 21.5 0 1 1 -47 0ZM1872.5 752.5a33.5 31 0 1 1 67 0a33.5 31 0 1 1 -67 0ZM1887 758a35.5 32.5 0 1 1 71 0a35.5 32.5 0 1 1 -71 0ZM1897.5 760.5a44 40.5 0 1 1 87.5 0a44 40.5 0 1 1 -87.5 0ZM1935.5 757.5a31.5 29 0 1 1 63 0a31.5 29 0 1 1 -63 0ZM1951.5 756a32 29.5 0 1 1 64 0a32 29.5 0 1 1 -64 0ZM1962 757a44 40.5 0 1 1 88 0a44 40.5 0 1 1 -88 0ZM1991.5 754a34 31.5 0 1 1 68.5 0a34 31.5 0 1 1 -68.5 0ZM2025.5 745.5a23.5 21.5 0 1 1 47 0a23.5 21.5 0 1 1 -47 0ZM2030 750a42.5 39 0 1 1 84.5 0a42.5 39 0 1 1 -84.5 0ZM2068.5 739.5a23.5 21.5 0 1 1 46.5 0a23.5 21.5 0 1 1 -46.5 0ZM2085 743a28 25.5 0 1 1 55.5 0a28 25.5 0 1 1 -55.5 0ZM2090.5 743.5a43 39.5 0 1 1 86 0a43 39.5 0 1 1 -86 0ZM2125.5 737a26 24 0 1 1 52 0a26 24 0 1 1 -52 0ZM2142 737.5a34.5 31.5 0 1 1 68.5 0a34.5 31.5 0 1 1 -68.5 0ZM2172 736a24 22 0 1 1 47.5 0a24 22 0 1 1 -47.5 0ZM2185 734.5a31.5 29 0 1 1 63.5 0a31.5 29 0 1 1 -63.5 0ZM2207.5 731.5a32.5 30 0 1 1 65 0a32.5 30 0 1 1 -65 0ZM2225.5 728a30 28 0 1 1 60.5 0a30 28 0 1 1 -60.5 0ZM2240.5 726.5a38.5 35.5 0 1 1 76.5 0a38.5 35.5 0 1 1 -76.5 0ZM2254 719.5a41.5 38 0 1 1 83 0a41.5 38 0 1 1 -83 0ZM2287 707a33 30 0 1 1 65.5 0a33 30 0 1 1 -65.5 0ZM2294.5 702a41 38 0 1 1 82.5 0a41 38 0 1 1 -82.5 0ZM2320 692a30 27.5 0 1 1 60 0a30 27.5 0 1 1 -60 0ZM2328.5 685.5a42.5 39 0 1 1 85 0a42.5 39 0 1 1 -85 0ZM2355 669a33.5 31 0 1 1 67 0a33.5 31 0 1 1 -67 0ZM2382 656.5a27 25 0 1 1 54 0a27 25 0 1 1 -54 0ZM2403.5 644a23 21 0 1 1 46 0a23 21 0 1 1 -46 0ZM2407 636a39 36 0 1 1 78 0a39 36 0 1 1 -78 0ZM2423 631a40.5 37.5 0 1 1 81.5 0a40.5 37.5 0 1 1 -81.5 0ZM2451.5 617.5a32.5 30 0 1 1 65 0a32.5 30 0 1 1 -65 0ZM2466.5 611a38.5 35 0 1 1 76.5 0a38.5 35 0 1 1 -76.5 0ZM2492.5 605a28 25.5 0 1 1 56 0a28 25.5 0 1 1 -56 0ZM2507.5 599.5a32 29.5 0 1 1 64 0a32 29.5 0 1 1 -64 0ZM2539.5 591a23.5 21.5 0 1 1 46.5 0a23.5 21.5 0 1 1 -46.5 0ZM2562 588.5a25.5 23.5 0 1 1 50.5 0a25.5 23.5 0 1 1 -50.5 0ZM2569.5 587.5a40.5 37.5 0 1 1 81.5 0a40.5 37.5 0 1 1 -81.5 0ZM2582.5 581a43 39.5 0 1 1 86 0a43 39.5 0 1 1 -86 0ZM2626.5 575a22.5 21 0 1 1 45.5 0a22.5 21 0 1 1 -45.5 0ZM2623.5 579a41.5 38 0 1 1 83 0a41.5 38 0 1 1 -83 0ZM2654 571.5a34 31.5 0 1 1 68.5 0a34 31.5 0 1 1 -68.5 0ZM2671.5 568.5a37.5 34.5 0 1 1 75.5 0a37.5 34.5 0 1 1 -75.5 0ZM2687.5 566.5a36 33 0 1 1 72 0a36 33 0 1 1 -72 0ZM2724 556.5a22 20 0 1 1 43.5 0a22 20 0 1 1 -43.5 0ZM2744 554.5a25 23 0 1 1 50.5 0a25 23 0 1 1 -50.5 0ZM2756.5 560.5a38.5 35.5 0 1 1 77 0a38.5 35.5 0 1 1 -77 0ZM2780 562a37 34 0 1 1 74 0a37 34 0 1 1 -74 0ZM2798 563.5a43.5 40 0 1 1 87.5 0a43.5 40 0 1 1 -87.5 0ZM2829.5 563a32.5 30 0 1 1 64.5 0a32.5 30 0 1 1 -64.5 0ZM2852 571.5a30 27.5 0 1 1 59.5 0a30 27.5 0 1 1 -59.5 0ZM2859.5 577.5a39 36 0 1 1 78 0a39 36 0 1 1 -78 0ZM2887.5 580.5a34.5 31.5 0 1 1 69 0a34.5 31.5 0 1 1 -69 0ZM2900 585.5a38.5 35.5 0 1 1 77.5 0a38.5 35.5 0 1 1 -77.5 0ZM2933 583a31 28.5 0 1 1 62 0a31 28.5 0 1 1 -62 0ZM2952 590a36.5 33.5 0 1 1 72.5 0a36.5 33.5 0 1 1 -72.5 0ZM2978.5 589a30.5 28 0 1 1 61 0a30.5 28 0 1 1 -61 0ZM3004 584.5a30 27.5 0 1 1 59.5 0a30 27.5 0 1 1 -59.5 0ZM3029 584.5a24.5 22.5 0 1 1 49.5 0a24.5 22.5 0 1 1 -49.5 0ZM3036 585a42 38.5 0 1 1 84 0a42 38.5 0 1 1 -84 0ZM3051.5 583.5a42 39 0 1 1 84.5 0a42 39 0 1 1 -84.5 0ZM3094 580.5a23 21 0 1 1 45.5 0a23 21 0 1 1 -45.5 0ZM3102 586a34.5 31.5 0 1 1 69 0a34.5 31.5 0 1 1 -69 0ZM3114.5 588a41.5 38.5 0 1 1 83 0a41.5 38.5 0 1 1 -83 0ZM3150.5 593a24.5 22.5 0 1 1 49 0a24.5 22.5 0 1 1 -49 0ZM3164.5 602.5a32 29.5 0 1 1 64.5 0a32 29.5 0 1 1 -64.5 0ZM3196 610a25.5 23.5 0 1 1 50.5 0a25.5 23.5 0 1 1 -50.5 0Z" />
            </defs>
            <use href="#phR4" className="ph-n" />
            <use href="#phR4c" className="ph-n" />
            <use href="#phR4" className="ph-j" />
            <use href="#phR4c" className="ph-j" />
            <use href="#phR4" className="ph-lit" />
            <use href="#phR4c" className="ph-lit" />
          </svg>
          <svg className="ph-c ph-pps" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <g className="ph-pap" style={{ '--i': 0 } as CSSProperties} transform="translate(1580 600) scale(1.3)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 1 } as CSSProperties} transform="translate(1690 560) scale(1)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 2 } as CSSProperties} transform="translate(2160 590) scale(1.2)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 3 } as CSSProperties} transform="translate(1020 650) scale(1.1)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 4 } as CSSProperties} transform="translate(2390 650) scale(1.4)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 5 } as CSSProperties} transform="translate(1830 690) scale(0.9)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 6 } as CSSProperties} transform="translate(730 700) scale(1.2)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 7 } as CSSProperties} transform="translate(2700 640) scale(1.2)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
            <g className="ph-pap" style={{ '--i': 8 } as CSSProperties} transform="translate(450 650) scale(1)">
              <path className="ph-aile ph-aile-g" d="M0 0C-8 -14 -22 -14 -20 -3C-19 5 -8 6 0 2Z" />
              <path className="ph-aile ph-aile-d" d="M0 0C8 -14 22 -14 20 -3C19 5 8 6 0 2Z" />
              <circle r="1.6" cy="1" fill="#3a2410" />
            </g>
          </svg>
          <svg className="ph-c ph-r5" viewBox="0 0 3200 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <path id="phR5" d="M-40 900L-40 673.5L-28 669L-16 664.5L-4 660L8 654.5L20 649L32 643L44 636.5L56 630L68 623.5L80 617.5L92 612.5L104 608.5L116 605.5L128 603.5L140 603L152 603.5L164 605L176 607L188 609.5L200 612L212 614L224 616L236 618L248 619L260 620.5L272 621.5L284 623L296 624.5L308 627.5L320 630.5L332 635L344 640.5L356 646.5L368 653L380 660L392 667.5L404 674L416 680.5L428 686.5L440 691.5L452 695.5L464 699L476 702L488 704.5L500 707L512 709.5L524 713L536 717L548 721.5L560 726.5L572 732L584 737.5L596 743L608 748.5L620 753.5L632 757.5L644 760.5L656 763L668 764L680 764.5L692 764.5L704 764.5L716 764L728 764L740 764.5L752 765.5L764 767L776 769L788 771L800 773.5L812 776L824 778L836 779L848 780L860 780L872 779L884 778L896 776.5L908 774.5L920 773.5L932 773L944 773L956 774L968 776L980 779.5L992 783L1004 787.5L1016 792.5L1028 797L1040 801.5L1052 805.5L1064 808.5L1076 810.5L1088 812.5L1100 813L1112 813.5L1124 814L1136 814.5L1148 815L1160 816L1172 817.5L1184 819.5L1196 822L1208 825L1220 828L1232 830.5L1244 833L1256 834.5L1268 835L1280 835L1292 834.5L1304 833L1316 831L1328 829L1340 827.5L1352 826L1364 825.5L1376 825.5L1388 826.5L1400 828.5L1412 831L1424 834L1436 837L1448 840L1460 842.5L1472 844.5L1484 845.5L1496 846L1508 846L1520 845.5L1532 844.5L1544 843.5L1556 843L1568 842.5L1580 842.5L1592 843.5L1604 845.5L1616 847.5L1628 850L1640 852L1652 854.5L1664 856.5L1676 857.5L1688 857.5L1700 857L1712 855.5L1724 853L1736 850L1748 847L1760 844L1772 841.5L1784 839L1796 837.5L1808 836.5L1820 836.5L1832 837L1844 837.5L1856 838L1868 838.5L1880 838.5L1892 837.5L1904 836L1916 834L1928 831L1940 827.5L1952 824L1964 820.5L1976 817L1988 814.5L2000 812L2012 811L2024 810L2036 810L2048 810L2060 810.5L2072 810.5L2084 810.5L2096 809.5L2108 807.5L2120 805L2132 801.5L2144 797L2156 792.5L2168 787.5L2180 783L2192 778.5L2204 774.5L2216 771.5L2228 769.5L2240 767.5L2252 766.5L2264 766L2276 765L2288 764.5L2300 763L2312 761L2324 758.5L2336 755.5L2348 751.5L2360 747.5L2372 743L2384 738.5L2396 735L2408 731.5L2420 729L2432 727L2444 726L2456 725.5L2468 725.5L2480 725.5L2492 725L2504 724.5L2516 723L2528 720.5L2540 717.5L2552 713.5L2564 709L2576 703.5L2588 698.5L2600 693L2612 688.5L2624 684L2636 680.5L2648 677.5L2660 675.5L2672 673.5L2684 672L2696 670.5L2708 668.5L2720 666L2732 663L2744 659.5L2756 655L2768 650L2780 644.5L2792 639L2804 633.5L2816 628.5L2828 624.5L2840 621L2852 618L2864 616.5L2876 615.5L2888 614.5L2900 614.5L2912 614L2924 613.5L2936 612.5L2948 610.5L2960 608.5L2972 606L2984 603L2996 599.5L3008 596.5L3020 594L3032 592.5L3044 591.5L3056 592L3068 593L3080 595.5L3092 598.5L3104 602L3116 606L3128 610L3140 613.5L3152 617L3164 620L3176 622.5L3188 625L3200 627L3212 629.5L3224 632L3236 635.5L3236 900Z" />
              <path id="phR5c" d="M-65.5 680a35.5 32.5 0 1 1 70.5 0a35.5 32.5 0 1 1 -70.5 0ZM-53.5 672a51.5 47 0 1 1 102.5 0a51.5 47 0 1 1 -102.5 0ZM2 651a28 25.5 0 1 1 55.5 0a28 25.5 0 1 1 -55.5 0ZM5 647a52.5 48.5 0 1 1 105.5 0a52.5 48.5 0 1 1 -105.5 0ZM45.5 627a38.5 35 0 1 1 76.5 0a38.5 35 0 1 1 -76.5 0ZM81.5 614.5a31.5 29 0 1 1 63 0a31.5 29 0 1 1 -63 0ZM80 619.5a55 50.5 0 1 1 110 0a55 50.5 0 1 1 -110 0ZM120 617.5a44 40.5 0 1 1 88 0a44 40.5 0 1 1 -88 0ZM143.5 623a43 39.5 0 1 1 86 0a43 39.5 0 1 1 -86 0ZM167 635.5a55 50.5 0 1 1 109.5 0a55 50.5 0 1 1 -109.5 0ZM193 634.5a50 46 0 1 1 99.5 0a50 46 0 1 1 -99.5 0ZM216.5 639.5a52 48 0 1 1 104.5 0a52 48 0 1 1 -104.5 0ZM242.5 639.5a52 48 0 1 1 104 0a52 48 0 1 1 -104 0ZM272 646a48.5 44.5 0 1 1 97 0a48.5 44.5 0 1 1 -97 0ZM301 651a39.5 36.5 0 1 1 79 0a39.5 36.5 0 1 1 -79 0ZM335 664.5a30 27.5 0 1 1 60.5 0a30 27.5 0 1 1 -60.5 0ZM338.5 684a50.5 46.5 0 1 1 100.5 0a50.5 46.5 0 1 1 -100.5 0ZM378 697.5a42 39 0 1 1 84.5 0a42 39 0 1 1 -84.5 0ZM398.5 707.5a49 45 0 1 1 98 0a49 45 0 1 1 -98 0ZM430 718a45 41.5 0 1 1 90.5 0a45 41.5 0 1 1 -90.5 0ZM458.5 726a53 48.5 0 1 1 106 0a53 48.5 0 1 1 -106 0ZM471 733a62 57 0 1 1 124 0a62 57 0 1 1 -124 0ZM525.5 738a35 32.5 0 1 1 70 0a35 32.5 0 1 1 -70 0ZM566 754a27 25 0 1 1 54 0a27 25 0 1 1 -54 0ZM565 770a51 47 0 1 1 102 0a51 47 0 1 1 -102 0ZM608.5 769a28 26 0 1 1 56 0a28 26 0 1 1 -56 0ZM624 775.5a38 35 0 1 1 76 0a38 35 0 1 1 -76 0ZM638 780.5a56.5 52 0 1 1 113 0a56.5 52 0 1 1 -113 0ZM671.5 777a43 39.5 0 1 1 85.5 0a43 39.5 0 1 1 -85.5 0ZM704 775a30 28 0 1 1 60.5 0a30 28 0 1 1 -60.5 0ZM709 783.5a57.5 53 0 1 1 115.5 0a57.5 53 0 1 1 -115.5 0ZM753 784a40 36.5 0 1 1 80 0a40 36.5 0 1 1 -80 0ZM764.5 791.5a50 46 0 1 1 100 0a50 46 0 1 1 -100 0ZM810 787a27 25 0 1 1 54.5 0a27 25 0 1 1 -54.5 0ZM828 793.5a32.5 30 0 1 1 65 0a32.5 30 0 1 1 -65 0ZM850.5 791a37.5 34.5 0 1 1 75 0a37.5 34.5 0 1 1 -75 0ZM878 786a37 34 0 1 1 74 0a37 34 0 1 1 -74 0ZM902.5 786.5a43.5 40 0 1 1 87 0a43.5 40 0 1 1 -87 0ZM928.5 793.5a50.5 46.5 0 1 1 101 0a50.5 46.5 0 1 1 -101 0ZM965.5 795a33 30.5 0 1 1 66.5 0a33 30.5 0 1 1 -66.5 0ZM969 811.5a52 48 0 1 1 104.5 0a52 48 0 1 1 -104.5 0ZM1018.5 818a35.5 33 0 1 1 71.5 0a35.5 33 0 1 1 -71.5 0ZM1043.5 822.5a42.5 39 0 1 1 84.5 0a42.5 39 0 1 1 -84.5 0ZM1071.5 827.5a39 36 0 1 1 78.5 0a39 36 0 1 1 -78.5 0ZM1096.5 831a50.5 46.5 0 1 1 100.5 0a50.5 46.5 0 1 1 -100.5 0ZM1124.5 833.5a54 50 0 1 1 108.5 0a54 50 0 1 1 -108.5 0ZM1167.5 840a41 38 0 1 1 82 0a41 38 0 1 1 -82 0ZM1170 846a59 54 0 1 1 118 0a59 54 0 1 1 -118 0ZM1225 846.5a28 26 0 1 1 56.5 0a28 26 0 1 1 -56.5 0ZM1246.5 844a32 29.5 0 1 1 64 0a32 29.5 0 1 1 -64 0ZM1259 847.5a53.5 49.5 0 1 1 107 0a53.5 49.5 0 1 1 -107 0ZM1308 837a27 25 0 1 1 54.5 0a27 25 0 1 1 -54.5 0ZM1301.5 842.5a57.5 53 0 1 1 115.5 0a57.5 53 0 1 1 -115.5 0ZM1323.5 845.5a60 55 0 1 1 120 0a60 55 0 1 1 -120 0ZM1378.5 845.5a41 38 0 1 1 82 0a41 38 0 1 1 -82 0ZM1422.5 852a28 26 0 1 1 56 0a28 26 0 1 1 -56 0ZM1443.5 856.5a33.5 31 0 1 1 67 0a33.5 31 0 1 1 -67 0ZM1465.5 857.5a34.5 32 0 1 1 69 0a34.5 32 0 1 1 -69 0ZM1487 861a41 38 0 1 1 82 0a41 38 0 1 1 -82 0ZM1497.5 860.5a59 54.5 0 1 1 118 0a59 54.5 0 1 1 -118 0ZM1549 856.5a39.5 36.5 0 1 1 79 0a39.5 36.5 0 1 1 -79 0ZM1558 865.5a54 49.5 0 1 1 107.5 0a54 49.5 0 1 1 -107.5 0ZM1603 869.5a45.5 41.5 0 1 1 90.5 0a45.5 41.5 0 1 1 -90.5 0ZM1617 877a60 55 0 1 1 120 0a60 55 0 1 1 -120 0ZM1655 874a51 47 0 1 1 102 0a51 47 0 1 1 -102 0ZM1699 861a36.5 33.5 0 1 1 72.5 0a36.5 33.5 0 1 1 -72.5 0ZM1717 857a46 42.5 0 1 1 92 0a46 42.5 0 1 1 -92 0ZM1764.5 847.5a31.5 29 0 1 1 63.5 0a31.5 29 0 1 1 -63.5 0ZM1779.5 850a36.5 33.5 0 1 1 73 0a36.5 33.5 0 1 1 -73 0ZM1809.5 846a31 28.5 0 1 1 62 0a31 28.5 0 1 1 -62 0ZM1811 859a61.5 56.5 0 1 1 123 0a61.5 56.5 0 1 1 -123 0ZM1864 851.5a43 39.5 0 1 1 85.5 0a43 39.5 0 1 1 -85.5 0ZM1877.5 844a62 57 0 1 1 123.5 0a62 57 0 1 1 -123.5 0ZM1933 832.5a29.5 27.5 0 1 1 59.5 0a29.5 27.5 0 1 1 -59.5 0ZM1959 825.5a31 28.5 0 1 1 62.5 0a31 28.5 0 1 1 -62.5 0ZM1975.5 827a44 40.5 0 1 1 88 0a44 40.5 0 1 1 -88 0ZM2014 825.5a36.5 34 0 1 1 73.5 0a36.5 34 0 1 1 -73.5 0ZM2033.5 824.5a52.5 48 0 1 1 105 0a52.5 48 0 1 1 -105 0ZM2045.5 825a60 55 0 1 1 119.5 0a60 55 0 1 1 -119.5 0ZM2078 820a58.5 54 0 1 1 117 0a58.5 54 0 1 1 -117 0ZM2109 808.5a55 50.5 0 1 1 110 0a55 50.5 0 1 1 -110 0ZM2130.5 798.5a53.5 49.5 0 1 1 107.5 0a53.5 49.5 0 1 1 -107.5 0ZM2153 792a52 48 0 1 1 104 0a52 48 0 1 1 -104 0ZM2190.5 781.5a40 37 0 1 1 80 0a40 37 0 1 1 -80 0ZM2212 783.5a53.5 49.5 0 1 1 107.5 0a53.5 49.5 0 1 1 -107.5 0ZM2246.5 775a40.5 37.5 0 1 1 81 0a40.5 37.5 0 1 1 -81 0ZM2248 780a62 57 0 1 1 124 0a62 57 0 1 1 -124 0ZM2278.5 773.5a56 51.5 0 1 1 112 0a56 51.5 0 1 1 -112 0ZM2318 763a47 43 0 1 1 94 0a47 43 0 1 1 -94 0ZM2347.5 752.5a44 40.5 0 1 1 88.5 0a44 40.5 0 1 1 -88.5 0ZM2398 740.5a27 24.5 0 1 1 53.5 0a27 24.5 0 1 1 -53.5 0ZM2422.5 737.5a32.5 30 0 1 1 65 0a32.5 30 0 1 1 -65 0ZM2443.5 740a36 33 0 1 1 72 0a36 33 0 1 1 -72 0ZM2486.5 735.5a26.5 24 0 1 1 52.5 0a26.5 24 0 1 1 -52.5 0ZM2493.5 733a41 37.5 0 1 1 81.5 0a41 37.5 0 1 1 -81.5 0ZM2530.5 721.5a29 26.5 0 1 1 58 0a29 26.5 0 1 1 -58 0ZM2538.5 713.5a43.5 40 0 1 1 87 0a43.5 40 0 1 1 -87 0ZM2582 698.5a29 27 0 1 1 58 0a29 27 0 1 1 -58 0ZM2598 695a39 36 0 1 1 78 0a39 36 0 1 1 -78 0ZM2620 686.5a38.5 35.5 0 1 1 77 0a38.5 35.5 0 1 1 -77 0ZM2650 686.5a40 36.5 0 1 1 79.5 0a40 36.5 0 1 1 -79.5 0ZM2657.5 684a57.5 53 0 1 1 115 0a57.5 53 0 1 1 -115 0ZM2717 670.5a31 28.5 0 1 1 62.5 0a31 28.5 0 1 1 -62.5 0ZM2716 668a53.5 49 0 1 1 106.5 0a53.5 49 0 1 1 -106.5 0ZM2748 650a45 41.5 0 1 1 90.5 0a45 41.5 0 1 1 -90.5 0ZM2762 643.5a55 50.5 0 1 1 110 0a55 50.5 0 1 1 -110 0ZM2790.5 637a57 52.5 0 1 1 114 0a57 52.5 0 1 1 -114 0ZM2819.5 630.5a55 50.5 0 1 1 110 0a55 50.5 0 1 1 -110 0ZM2844.5 628a52 48 0 1 1 104.5 0a52 48 0 1 1 -104.5 0ZM2869.5 632.5a55 50.5 0 1 1 110 0a55 50.5 0 1 1 -110 0ZM2904.5 623.5a53.5 49 0 1 1 106.5 0a53.5 49 0 1 1 -106.5 0ZM2953 611a38 35 0 1 1 76 0a38 35 0 1 1 -76 0ZM2992.5 603a31 28.5 0 1 1 62 0a31 28.5 0 1 1 -62 0ZM3029.5 599a26.5 24.5 0 1 1 53 0a26.5 24.5 0 1 1 -53 0ZM3038.5 608a43 39.5 0 1 1 86 0a43 39.5 0 1 1 -86 0ZM3066.5 611.5a35 32.5 0 1 1 70.5 0a35 32.5 0 1 1 -70.5 0ZM3093.5 624a43 39.5 0 1 1 86.5 0a43 39.5 0 1 1 -86.5 0ZM3116.5 633a49.5 45.5 0 1 1 99 0a49.5 45.5 0 1 1 -99 0ZM3171 635a29 27 0 1 1 58 0a29 27 0 1 1 -58 0Z" />
            </defs>
            <use href="#phR5" className="ph-n" />
            <use href="#phR5c" className="ph-n" />
            <use href="#phR5" className="ph-j" />
            <use href="#phR5c" className="ph-j" />
            <use href="#phR5" className="ph-lit" />
            <path className="ph-rim" d="M-40 673.5L-28 669L-16 664.5L-4 660L8 654.5L20 649L32 643L44 636.5L56 630L68 623.5L80 617.5L92 612.5L104 608.5L116 605.5L128 603.5L140 603L152 603.5L164 605L176 607L188 609.5L200 612L212 614L224 616L236 618L248 619L260 620.5L272 621.5L284 623L296 624.5L308 627.5L320 630.5L332 635L344 640.5L356 646.5L368 653L380 660L392 667.5L404 674L416 680.5L428 686.5L440 691.5L452 695.5L464 699L476 702L488 704.5L500 707L512 709.5L524 713L536 717L548 721.5L560 726.5L572 732L584 737.5L596 743L608 748.5L620 753.5L632 757.5L644 760.5L656 763L668 764L680 764.5L692 764.5L704 764.5L716 764L728 764L740 764.5L752 765.5L764 767L776 769L788 771L800 773.5L812 776L824 778L836 779L848 780L860 780L872 779L884 778L896 776.5L908 774.5L920 773.5L932 773L944 773L956 774L968 776L980 779.5L992 783L1004 787.5L1016 792.5L1028 797L1040 801.5L1052 805.5L1064 808.5L1076 810.5L1088 812.5L1100 813L1112 813.5L1124 814L1136 814.5L1148 815L1160 816L1172 817.5L1184 819.5L1196 822L1208 825L1220 828L1232 830.5L1244 833L1256 834.5L1268 835L1280 835L1292 834.5L1304 833L1316 831L1328 829L1340 827.5L1352 826L1364 825.5L1376 825.5L1388 826.5L1400 828.5L1412 831L1424 834L1436 837L1448 840L1460 842.5L1472 844.5L1484 845.5L1496 846L1508 846L1520 845.5L1532 844.5L1544 843.5L1556 843L1568 842.5L1580 842.5L1592 843.5L1604 845.5L1616 847.5L1628 850L1640 852L1652 854.5L1664 856.5L1676 857.5L1688 857.5L1700 857L1712 855.5L1724 853L1736 850L1748 847L1760 844L1772 841.5L1784 839L1796 837.5L1808 836.5L1820 836.5L1832 837L1844 837.5L1856 838L1868 838.5L1880 838.5L1892 837.5L1904 836L1916 834L1928 831L1940 827.5L1952 824L1964 820.5L1976 817L1988 814.5L2000 812L2012 811L2024 810L2036 810L2048 810L2060 810.5L2072 810.5L2084 810.5L2096 809.5L2108 807.5L2120 805L2132 801.5L2144 797L2156 792.5L2168 787.5L2180 783L2192 778.5L2204 774.5L2216 771.5L2228 769.5L2240 767.5L2252 766.5L2264 766L2276 765L2288 764.5L2300 763L2312 761L2324 758.5L2336 755.5L2348 751.5L2360 747.5L2372 743L2384 738.5L2396 735L2408 731.5L2420 729L2432 727L2444 726L2456 725.5L2468 725.5L2480 725.5L2492 725L2504 724.5L2516 723L2528 720.5L2540 717.5L2552 713.5L2564 709L2576 703.5L2588 698.5L2600 693L2612 688.5L2624 684L2636 680.5L2648 677.5L2660 675.5L2672 673.5L2684 672L2696 670.5L2708 668.5L2720 666L2732 663L2744 659.5L2756 655L2768 650L2780 644.5L2792 639L2804 633.5L2816 628.5L2828 624.5L2840 621L2852 618L2864 616.5L2876 615.5L2888 614.5L2900 614.5L2912 614L2924 613.5L2936 612.5L2948 610.5L2960 608.5L2972 606L2984 603L2996 599.5L3008 596.5L3020 594L3032 592.5L3044 591.5L3056 592L3068 593L3080 595.5L3092 598.5L3104 602L3116 606L3128 610L3140 613.5L3152 617L3164 620L3176 622.5L3188 625L3200 627L3212 629.5L3224 632L3236 635.5" />
          </svg>
        </div>
        <svg className="ph-fg ph-fg-g" viewBox="0 0 700 900" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">
          <g className="ph-fronde">
            <path d="M52.5 824.5L22.5 784L58 803ZM52.5 824.5L112.5 804L58 803ZM57 806.5L19.5 748.5L65.5 781.5ZM57 806.5L142.5 791.5L65.5 781.5ZM63.5 786L35.5 731.5L72.5 763ZM63.5 786L139.5 767L72.5 763ZM70.5 767.5L43.5 711L81 743.5ZM70.5 767.5L157 752.5L81 743.5ZM78 749L53.5 687L90 725ZM78 749L173.5 737.5L90 725ZM86.5 731.5L63.5 651.5L100.5 706ZM86.5 731.5L197 725.5L100.5 706ZM95.5 715L73.5 625L112.5 687ZM95.5 715L230 717L112.5 687ZM106.5 696.5L93 617.5L123.5 671ZM106.5 696.5L231.5 708L123.5 671ZM118 679.5L110.5 597L136 655ZM118 679.5L242.5 689L136 655ZM130 662.5L129 581L149.5 639ZM130 662.5L254.5 681L149.5 639ZM142 647.5L146.5 548.5L165 622ZM142 647.5L294 673L165 622ZM155.5 632L167 527L181 606.5ZM155.5 632L318 679.5L181 606.5ZM171 616L188.5 510L196.5 592.5ZM171 616L324 664L196.5 592.5ZM187 600.5L210.5 505.5L213 578.5ZM187 600.5L337.5 647L213 578.5ZM205 585L231.5 496.5L229.5 565.5ZM205 585L339 635L229.5 565.5ZM223 570.5L252.5 494L247.5 552.5ZM223 570.5L348 620L247.5 552.5ZM240.5 557.5L280 464.5L268.5 538.5ZM240.5 557.5L388 617.5L268.5 538.5ZM261 543.5L301.5 455L287.5 527ZM261 543.5L393 613.5L287.5 527ZM282 530L322.5 453.5L307.5 515.5ZM282 530L399 587.5L307.5 515.5ZM303 518L349 450.5L329.5 503.5ZM303 518L424.5 585L329.5 503.5ZM326 505.5L370.5 441L351.5 493ZM326 505.5L434.5 564L351.5 493ZM350 493.5L393 438.5L374 482.5ZM350 493.5L445.5 547.5L374 482.5ZM374 482.5L419.5 422.5L398.5 472ZM374 482.5L469 540.5L398.5 472ZM399 472L447.5 418L423.5 462ZM399 472L495 540L423.5 462ZM426.5 461L466 420.5L448 453ZM426.5 461L499.5 514.5L448 453ZM454 451L489 419.5L474 444ZM454 451L515 492.5L474 444ZM482 441.5L516 410L501 435.5ZM482 441.5L538 480.5L501 435.5ZM511 432.5L539.5 408.5L529 427.5ZM511 432.5L555 464L529 427.5Z" />
            <path d="M40 900Q70 560 520 430" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M107 812.5L67.5 784L108 791ZM107 812.5L150.5 786.5L108 791ZM108 790L54.5 745L109.5 765ZM108 790L170.5 756L109.5 765ZM109.5 766.5L60 720.5L112 742ZM109.5 766.5L172.5 733.5L112 742ZM111.5 743.5L65 696.5L115 719ZM111.5 743.5L176.5 716L115 719ZM114.5 721.5L68 674.5L119 696.5ZM114.5 721.5L185.5 690.5L119 696.5ZM118 701.5L60.5 634L124 672.5ZM118 701.5L213 664.5L124 672.5ZM122.5 679L77 619.5L129 652.5ZM122.5 679L207 647.5L129 652.5ZM127 660L72 584L136 629.5ZM127 660L240 635L136 629.5ZM133 638.5L90 563L142.5 610.5ZM133 638.5L234.5 619.5L142.5 610.5ZM139 620L93 535L150.5 589.5ZM139 620L261.5 593L150.5 589.5ZM147 599L112.5 527.5L158.5 572ZM147 599L255 580.5L158.5 572ZM154.5 580.5L123 492.5L168 553ZM154.5 580.5L273 575.5L168 553ZM163.5 562L137.5 485.5L178 535ZM163.5 562L283.5 560L178 535ZM172.5 544.5L151 454.5L189 517ZM172.5 544.5L301.5 541.5L189 517ZM183 527L167 443.5L200.5 500.5ZM183 527L313.5 530L200.5 500.5ZM195 508L188.5 433L211.5 486ZM195 508L299 514.5L211.5 486ZM207 491.5L205.5 426.5L224 470.5ZM207 491.5L307.5 502.5L224 470.5ZM219.5 476L222.5 400L238 455ZM219.5 476L325.5 497.5L238 455ZM232 461L240.5 381L253 439.5ZM232 461L353.5 486L253 439.5ZM248 444.5L259 384L266 427.5ZM248 444.5L336.5 464L266 427.5ZM262 431L278.5 357.5L282.5 413ZM262 431L367.5 459.5L282.5 413ZM279.5 416L296 367.5L297.5 401ZM279.5 416L359.5 445L297.5 401ZM296.5 402L314 356.5L314 389ZM296.5 402L365 430L314 389ZM314 389L333.5 346.5L331.5 377.5ZM314 389L379.5 414.5L331.5 377.5ZM332.5 376.5L352 340L349.5 366ZM332.5 376.5L389 399L349.5 366ZM352 364.5L370 337L368 355.5ZM352 364.5L396 382.5L368 355.5Z" />
            <path d="M110 900Q80 520 360 360" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M16.5 781.5L6.5 738.5L26.5 763.5ZM16.5 781.5L72.5 778L26.5 763.5ZM24 767.5L16.5 720.5L35.5 749.5ZM24 767.5L86 766.5L35.5 749.5ZM31.5 755L23.5 691L46 734ZM31.5 755L121 756.5L46 734ZM41 740.5L38.5 687L56 721.5ZM41 740.5L123.5 750L56 721.5ZM51 727.5L52.5 672L67 708.5ZM51 727.5L136.5 741.5L67 708.5ZM61.5 714.5L67 650L79 695.5ZM61.5 714.5L158 732L79 695.5ZM73 702L83 632L92 683ZM73 702L177.5 731.5L92 683ZM85 690L100.5 616L105.5 671ZM85 690L194.5 726L105.5 671ZM98.5 677.5L118 607L120 660ZM98.5 677.5L208 713L120 660ZM112 666L137 590L135 648.5ZM112 666L227 711.5L135 648.5ZM126.5 654.5L157.5 584L150.5 637.5ZM126.5 654.5L247 699.5L150.5 637.5ZM144 642L172.5 582L165.5 628ZM144 642L239 686.5L165.5 628ZM160 631.5L192.5 573.5L182.5 618ZM160 631.5L258.5 679L182.5 618ZM177 621L215.5 552L201 607.5ZM177 621L283 672L201 607.5ZM196 610L231 558L218 599ZM196 610L282.5 659.5L218 599ZM216 600L248 557.5L236.5 590ZM216 600L288 644L236.5 590ZM236 590.5L268.5 548L256 581ZM236 590.5L305 631.5L256 581ZM257 580.5L286 546L276 573ZM257 580.5L314 615.5L276 573ZM278.5 572L307.5 544L297 564.5ZM278.5 572L332.5 604L297 564.5ZM302 563L324 543L318 557ZM302 563L340 587L318 557Z" />
            <path d="M0 820Q60 650 310 560" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M266 854.5L253 809.5L275.5 835.5ZM266 854.5L325 847.5L275.5 835.5ZM274 838.5L264.5 792.5L285 819.5ZM274 838.5L340.5 835.5L285 819.5ZM282.5 823.5L276.5 763.5L296.5 804ZM282.5 823.5L365.5 830L296.5 804ZM292.5 809L292.5 745L308.5 789ZM292.5 809L383.5 819L308.5 789ZM304.5 794L310.5 734.5L322 775.5ZM304.5 794L396.5 816L322 775.5ZM316 781L330 705L337.5 761ZM316 781L435 812L337.5 761ZM330 767.5L351.5 685.5L353 748.5ZM330 767.5L453 809L353 748.5ZM346.5 753.5L371.5 692.5L368 737.5ZM346.5 753.5L450.5 798.5L368 737.5ZM362 742L397 672L387 725.5ZM362 742L483.5 803L387 725.5ZM380.5 729.5L419.5 654L405 715ZM380.5 729.5L495 785.5L405 715ZM399.5 718.5L444 644.5L425 705ZM399.5 718.5L514 789L425 705ZM419.5 707.5L471 641.5L446.5 695ZM419.5 707.5L538 782L446.5 695ZM442 697L490 641L467 686.5ZM442 697L540.5 760L467 686.5ZM465.5 687L512 641L489.5 678ZM465.5 687L553 751.5L489.5 678ZM488.5 678.5L546.5 627.5L515 669.5ZM488.5 678.5L591 754L515 669.5ZM516 669.5L561 633.5L538 663ZM516 669.5L589.5 727.5L538 663ZM542 662L591 622.5L565 655.5ZM542 662L617.5 725L565 655.5ZM571 654L609.5 624.5L591 649.5ZM571 654L626 698.5L591 649.5ZM600 647.5L637.5 622L620 643.5ZM600 647.5L651.5 689.5L620 643.5ZM631.5 641.5L658 627.5L648.5 638.5ZM631.5 641.5L666 669.5L648.5 638.5Z" />
            <path d="M250 900Q300 700 640 640" fill="none" strokeWidth="5" strokeLinecap="round" />
          </g>
        </svg>
        <svg className="ph-fg ph-fg-d" viewBox="0 0 700 900" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">
          <g className="ph-fronde">
            <path d="M52.5 824.5L22.5 781.5L58 803ZM52.5 824.5L113 808L58 803ZM57.5 805L29 758.5L65 783ZM57.5 805L124.5 787.5L65 783ZM63 788L25.5 724L73 761.5ZM63 788L161.5 768L73 761.5ZM70 769L36 695.5L81.5 742ZM70 769L176 758.5L81.5 742ZM78 750L50.5 676.5L90.5 724ZM78 750L182.5 736L90.5 724ZM86.5 731.5L63.5 659L100.5 706ZM86.5 731.5L196.5 731.5L100.5 706ZM95.5 715L74 620L112.5 687.5ZM95.5 715L228.5 713L112.5 687.5ZM106.5 696.5L93.5 608L123.5 671.5ZM106.5 696.5L227.5 709.5L123.5 671.5ZM117 680.5L107.5 589L137 653.5ZM117 680.5L262 692.5L137 653.5ZM130 662.5L128.5 584.5L149.5 639ZM130 662.5L255 688L149.5 639ZM143 646.5L147 552.5L164.5 623ZM143 646.5L279.5 682L164.5 623ZM157.5 630.5L167 545.5L179 608.5ZM157.5 630.5L286.5 662.5L179 608.5ZM172 615.5L188 527.5L195.5 593ZM172 615.5L312 658L195.5 593ZM188.5 599.5L208.5 519.5L211.5 579.5ZM188.5 599.5L313.5 646L211.5 579.5ZM205.5 584.5L230.5 498L229 566ZM205.5 584.5L330.5 632.5L229 566ZM223 570.5L252.5 493.5L247.5 552.5ZM223 570.5L347 623L247.5 552.5ZM240.5 557.5L279.5 460L268 539ZM240.5 557.5L385.5 628L268 539ZM261.5 543.5L299.5 467L287 527ZM261.5 543.5L385.5 601.5L287 527ZM280.5 531L329.5 441L309.5 514.5ZM280.5 531L425.5 603.5L309.5 514.5ZM303.5 518L348.5 441L329.5 503.5ZM303.5 518L422.5 588L329.5 503.5ZM325.5 506L375 430L352.5 492.5ZM325.5 506L447 572.5L352.5 492.5ZM348.5 494L399.5 424L375.5 482ZM348.5 494L464 570L375.5 482ZM374.5 482L417.5 434L398 472ZM374.5 482L464 538.5L398 472ZM398.5 472L448.5 419L424 462ZM398.5 472L497.5 536.5L424 462ZM425.5 461.5L471.5 413.5L449 452.5ZM425.5 461.5L511 524.5L449 452.5ZM454 451L489 419.5L474 444ZM454 451L514.5 496.5L474 444ZM481.5 441.5L517.5 407L501.5 435.5ZM481.5 441.5L541.5 488.5L501.5 435.5ZM511 432.5L541 410L529 427.5ZM511 432.5L558.5 466.5L529 427.5Z" />
            <path d="M40 900Q70 560 520 430" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M107 812.5L67 782L108 791ZM107 812.5L150.5 783L108 791ZM108 789L66.5 752.5L109.5 766.5ZM108 789L157 756.5L109.5 766.5ZM109.5 766.5L61 725.5L112 742ZM109.5 766.5L171.5 736.5L112 742ZM111.5 745L54 695L115 717.5ZM111.5 745L191.5 707.5L115 717.5ZM114.5 722L63 666.5L119 695.5ZM114.5 722L192.5 687L119 695.5ZM118 701.5L61 641.5L124 672.5ZM118 701.5L212.5 670.5L124 672.5ZM122.5 678.5L78 616L129 652.5ZM122.5 678.5L205.5 655.5L129 652.5ZM127 659.5L74 587L136 630ZM127 659.5L236.5 637.5L136 630ZM132.5 639.5L82.5 557L143 609.5ZM132.5 639.5L250 618.5L143 609.5ZM139 620L93 539L151 589.5ZM139 620L262 601L151 589.5ZM146 600.5L104.5 511.5L159.5 570.5ZM146 600.5L275 593L159.5 570.5ZM154.5 581L121 501.5L168.5 552.5ZM154.5 581L279 571.5L168.5 552.5ZM164 561.5L140.5 487L177.5 535.5ZM164 561.5L273.5 558L177.5 535.5ZM173.5 543L156 467L188 518.5ZM173.5 543L281.5 548L188 518.5ZM183 526.5L168.5 443.5L200 501ZM183 526.5L306.5 530.5L200 501ZM195 508L188.5 432.5L211.5 486ZM195 508L298.5 517.5L211.5 486ZM206 493.5L202.5 404.5L225.5 469ZM206 493.5L337 506.5L225.5 469ZM220 475.5L223 409.5L237.5 455.5ZM220 475.5L319.5 489.5L237.5 455.5ZM232.5 461L240.5 388.5L252.5 440ZM232.5 461L347.5 483.5L252.5 440ZM246.5 446L259.5 369.5L267.5 426ZM246.5 446L361.5 477L267.5 426ZM263 430L277.5 374L281.5 414ZM263 430L353 453.5L281.5 414ZM278.5 416.5L298 356.5L298.5 400.5ZM278.5 416.5L374 450L298.5 400.5ZM295.5 403L316.5 345.5L315 388.5ZM295.5 403L380.5 432L315 388.5ZM314 389.5L334 347L331.5 377ZM314 389.5L381.5 418.5L331.5 377ZM333 376.5L351 343.5L349 366.5ZM333 376.5L383.5 395.5L349 366.5ZM352 364.5L370 336.5L368 355.5ZM352 364.5L396 385L368 355.5Z" />
            <path d="M110 900Q80 520 360 360" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M16.5 781.5L6.5 743L26.5 763.5ZM16.5 781.5L72.5 775.5L26.5 763.5ZM24 767.5L16 719L35.5 749ZM24 767.5L88 769.5L35.5 749ZM31.5 755L24 696.5L46 734ZM31.5 755L119.5 758.5L46 734ZM40.5 741.5L36.5 673L56.5 720.5ZM40.5 741.5L140.5 749L56.5 720.5ZM51 727.5L52 663L67.5 708ZM51 727.5L144.5 742L67.5 708ZM61.5 714.5L67 646.5L79 695.5ZM61.5 714.5L157.5 736.5L79 695.5ZM73 702L83 628.5L92 683ZM73 702L176.5 728L92 683ZM85.5 689.5L100.5 619L105.5 671.5ZM85.5 689.5L191 726.5L105.5 671.5ZM99 677L117 618L119 660.5ZM99 677L194 706.5L119 660.5ZM112 666L137 593L135 648.5ZM112 666L227.5 705.5L135 648.5ZM127.5 654L155.5 586L150 638ZM127.5 654L236.5 704.5L150 638ZM143.5 642.5L173.5 578L166 628ZM143.5 642.5L244 686.5L166 628ZM160.5 631L191 575L182 618ZM160.5 631L250.5 673.5L182 618ZM178 620.5L211 561.5L200 608.5ZM178 620.5L268.5 669.5L200 608.5ZM196.5 610L229.5 558.5L217.5 599ZM196.5 610L277.5 657L217.5 599ZM216 600L247.5 557L236 590ZM216 600L287.5 638L236 590ZM236 590L268 553L256 581.5ZM236 590L304 629L256 581.5ZM256.5 581L291 542.5L277 572.5ZM256.5 581L325.5 628L277 572.5ZM279 572L306.5 542L297 565ZM279 572L330 602L297 565ZM302 563L324 543.5L318 557ZM302 563L339.5 584.5L318 557Z" />
            <path d="M0 820Q60 650 310 560" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M266 854.5L253 814L275.5 835.5ZM266 854.5L325.5 851L275.5 835.5ZM273.5 838.5L264 791.5L285.5 819.5ZM273.5 838.5L343 839L285.5 819.5ZM282.5 823.5L276.5 768.5L296.5 804ZM282.5 823.5L364 832L296.5 804ZM293 808.5L293 755L308.5 789.5ZM293 808.5L376.5 822L308.5 789.5ZM304 794.5L310 725L322 775ZM304 794.5L405 818L322 775ZM316 781L330 700.5L337.5 761ZM316 781L434.5 817.5L337.5 761ZM330 767.5L351.5 694L353 748.5ZM330 767.5L451.5 805L353 748.5ZM346.5 753.5L371 685.5L368 738ZM346.5 753.5L446.5 788L368 738ZM363 741L394 672L386 726ZM363 741L469 793.5L386 726ZM380 729.5L419.5 657.5L405 715ZM380 729.5L495.5 792L405 715ZM400 718L440.5 659L424 705.5ZM400 718L503 779.5L424 705.5ZM419 708L473 637.5L446.5 695ZM419 708L543.5 782L446.5 695ZM440.5 697.5L497.5 626L468.5 686ZM440.5 697.5L559.5 774.5L468.5 686ZM465 687.5L516.5 635.5L490 678ZM465 687.5L562.5 757L490 678ZM489 678.5L544 627L514.5 670ZM489 678.5L586 750.5L514.5 670ZM516 669.5L560.5 633L538 663ZM516 669.5L589 729L538 663ZM542 662L590.5 620L565 655.5ZM542 662L616.5 722L565 655.5ZM570 654.5L616.5 621.5L592 649.5ZM570 654.5L637.5 713.5L592 649.5ZM600.5 647.5L636 625L619.5 643.5ZM600.5 647.5L649 687L619.5 643.5ZM631.5 641.5L658 624.5L648.5 638.5ZM631.5 641.5L665.5 670L648.5 638.5Z" />
            <path d="M250 900Q300 700 640 640" fill="none" strokeWidth="5" strokeLinecap="round" />
          </g>
        </svg>
        <div className="ph-veil" />
        <div className="ph-veil2" />
        <div className="ph-cadre" />
        <div className="ph-noir" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
