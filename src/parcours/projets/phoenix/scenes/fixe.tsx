/** Valley behind scenes 1 to 3: plain sky, four hills, the pavilion. Flat colours only. phoenix.css places everything; main.ts only sends how far the camera has gone (--a, --b). */
export default function Fixe() {
  return (
    <div className="ph-vallee" id="ph-vallee" aria-hidden="true">
      <Colline n={1}>
        <path d="M0 640C120 590 210 560 330 585C440 608 520 660 640 640C780 617 850 540 980 545C1110 550 1180 620 1280 610C1350 603 1400 580 1440 560V1800H0Z" />
      </Colline>
      <Colline n={2}>
        <path d="M0 720C140 700 250 640 400 660C560 680 640 740 800 720C960 700 1060 640 1200 655C1310 667 1380 700 1440 690V1800H0Z" />
      </Colline>
      <Colline n={3}>
        <path d="M0 800C160 760 300 790 430 792C560 794 700 830 860 820C1040 808 1180 750 1440 780V1800H0Z" />
        <path d="M1010 812V764M1268 766V706M1310 766V726" fill="none" stroke="#3b2115" strokeWidth="5" />
        <path d="M1010 722a24 30 0 1 1 0 60a24 30 0 1 1 0-60ZM1268 652a30 38 0 1 1 0 76a30 38 0 1 1 0-76ZM1310 688a22 27 0 1 1 0 54a22 27 0 1 1 0-54Z" fill="#2a7a58" />
      </Colline>
      <svg className="ph-pavillon" viewBox="-500 -450 1000 590" focusable="false">
        <path d="M-426 34L-480 130H480L426 34Z" fill="#36463c" />
        <path d="M-426 66H426M-448 92H448M-466 118H466" fill="none" stroke="#46594c" strokeWidth="18" strokeDasharray="46 10" />
        <path d="M-436 14V30A436 54 0 0 0 436 30V14Z" fill="#3b2115" />
        <ellipse cy="14" rx="436" ry="46" fill="#8a5a36" />
        <path d="M-370 -128H370V-6Q0 22 -370 -6Z" fill="#f2b233" />
        <path d="M-300 -40h92v30h-92zM-186 -30h64v22h-64zM-60 -26h120v20h-120zM146 -32h70v24h-70zM238 -46h68v36h-68z" fill="#5a3420" />
        <g fill="none" stroke="#3b2115">
          <path d="M-364 -130V23M-312 -130V32M-260 -130V38M-208 -130V42M-156 -130V45M-104 -130V47M-52 -130V48M0 -130V48M52 -130V48M104 -130V47M156 -130V45M208 -130V42M260 -130V38M312 -130V32M364 -130V23" strokeWidth="8" />
          <path d="M-428 2A428 44 0 0 0 428 2" strokeWidth="28" strokeDasharray="3 19" />
        </g>
        <path d="M-428 -13A428 44 0 0 0 428 -13" fill="none" stroke="#b5793f" strokeWidth="5" />
        <path d="M-432 -138A432 54 0 0 0 432 -138" fill="none" stroke="#8a5a2e" strokeWidth="20" strokeDasharray="9 5" />
        <path d="M-432 -142Q-190 -210 -5 -392H5Q190 -210 432 -142A432 52 0 0 1 -432 -142Z" fill="#c98f4f" />
        <path d="M0 -392H5Q190 -210 432 -142A432 52 0 0 1 90 -91Q70 -250 0 -392Z" fill="#ae7840" />
        <path d="M-3 -384Q-140 -262 -270 -105M-2 -384Q-70 -262 -130 -96M0 -382Q-8 -250 -10 -92" fill="none" stroke="#ae7840" strokeWidth="3" />
        <path d="M0 -390V-432" stroke="#3b2115" strokeWidth="6" />
        <circle cy="-436" r="9" fill="#ffcd02" />
      </svg>
      <Colline n={4}>
        <path d="M0 850C180 826 300 846 470 842C660 838 800 866 1000 856C1180 847 1300 822 1440 838V1800H0Z" />
        <path d="M148 838a22 22 0 0 1 43 -6a18 18 0 0 1 23 16zM852 862a24 24 0 0 1 47 -7a18 18 0 0 1 23 12zM1154 846a26 26 0 0 1 51 -8a20 20 0 0 1 27 14z" />
      </Colline>
    </div>
  );
}

function Colline({ n, children }: { n: number; children: React.ReactNode }) {
  return <svg className={`ph-colline ph-col${n}`} viewBox="0 0 1440 900" preserveAspectRatio="none" focusable="false">{children}</svg>;
}
