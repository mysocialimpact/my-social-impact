// The photograph stays untouched. Register each sitter to the same 1120-unit
// square in the shader, with eyes near y=460, before sampling either pass.
export type Identity = {
  farEye: [number, number];
  crop: [number, number, number];
  head: string;
  shirt: string;
  relief: string;
};

export const marcus: Identity = {
  farEye: [640, 470],
  crop: [0, 80, 1120],
  // Silhouette in source pixels. Keep the flyaway highlights in the hair,
  // but reject the bright artwork and drips on the wall behind the sitter.
  head: `M 260 481 Q 259 402 282 333 Q 318 245 392 199
    C 420 185 440 153 470 155 L 495 154 Q 520 146 552 165
    Q 602 178 633 243 Q 669 268 702 326 Q 730 397 712 499
    L 719 531 Q 714 611 700 664 Q 691 737 658 791
    Q 633 833 603 856 Q 658 945 618 1133 L 294 1049
    Q 235 936 265 844 L 299 766 L 285 657
    Q 264 662 257 618 Q 227 561 231 509 Q 236 477 260 481 Z`,
  shirt: `M 298 757 Q 258 783 210 888 Q 168 920 149 922
    Q 58 960 0 996 V 1320 H 1120 L 990 981
    Q 938 870 888 862 Q 785 811 653 805 L 602 851
    Q 653 935 624 1059 L 595 1201 L 311 1051
    Q 205 883 298 757 Z`,
  // Hand-registered depth and light rig. No movement of the eyes or mouth.
  relief: `
  vec2 q = p - vec2(480., 458.);
  float skull = sqrt(max(0., 1.-dot(q/vec2(258.,393.),q/vec2(258.,393.))));
  float nose = oval(p,vec2(542.,572.),vec2(43.,54.));
  float bridge = oval(p,vec2(538.,500.),vec2(32.,89.));
  float sockets = oval(p,vec2(424.,458.),vec2(60.,29.))
                + oval(p,vec2(638.,470.),vec2(51.,26.));
  float cheek = oval(p,vec2(410.,536.),vec2(83.,53.));
  float jaw = oval(p,vec2(508.,731.),vec2(111.,91.));
  float depth = 152.*skull + 46.*nose + 28.*bridge - 23.*sockets
              + 18.*cheek + 59.*jaw - 20.*smoothstep(711.,826.,p.y);

  float key = oval(p,vec2(438.,322.),vec2(198.,255.));
  float bounce = oval(p,vec2(517.,676.),vec2(135.,145.));
  float rim = oval(p,vec2(296.,287.),vec2(41.,143.));
  float light = .12 + .83*key + .28*cheek + .64*bounce + .24*rim
              + .18*nose + .15*bridge + .38*sockets;
  light += .42*oval(p,vec2(444.,112.),vec2(170.,89.));
  float collar = smoothstep(695.,929.,p.y);
  float face = smoothstep(0.,.47,skull);
  light *= mix(.29,1.,smoothstep(.0,.45,skull)+.5*collar);
  light += .27*collar;
  float right = smoothstep(516.,623.,p.x);
  light = mix(light, 1.28 + .64*sockets + .14*(1.-face),right);
  light *= .69+.31*smoothstep(256.,363.,p.x);
  // The transition bends around the nose and follows the cheek and jaw.
  float frontier = 540. + 45.*nose + 18.*bridge - 6.*cheek + 14.*jaw
                 - 166.*smoothstep(690.,911.,p.y)
                 - 94.*(1.-smoothstep(135.,413.,p.y));
  `,
};
