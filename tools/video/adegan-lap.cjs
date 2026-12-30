// Video "satu putaran Aventador" di Sakura: 30 birama (41,4 dtk). Putaran dicatat waktu nyata tanpa potongan: gambar ke-L0 simulasi = lewat garis, 18 birama = 0:24.817
const B = b => Math.round(b * 240 / 174 * 60), L0 = 1594, F = 331; exports.B = B; exports.F = F; const M = 'lb:Surya Purnama';
const diam = (id, a, z, kam, mulai = 1.2) => ({ id, a: B(a), n: B(z) - B(a), trek: 'sakura', mobil: M, auto: 0, mulai, kam });
// jalan(id, birama video mulai, selesai, kamera): waktu nyata, bersambung persis
const jalan = (id, a, z, kam) => ({ id, a: B(a), n: B(z) - B(a), trek: 'sakura', mobil: M, auto: 1.04, mulai: (L0 + B(a) - F) / 60, kam });
const lambat = (id, a, z, dari, l, kam) => ({ id, a: B(a), n: B(z) - B(a), trek: 'sakura', mobil: M, auto: 1.04, mulai: (L0 + dari) / 60, lambat: l, kam });
exports.ADEGAN = [
  diam('00', 0, 1, `rel(.62-.1*k,.34-.3*k,.055,.16,0,.05,.42)`),
  diam('01', 1, 2, `rel(.3-.5*k,-.62,.08,.2-.4*k,0,.075,.5)`),
  diam('02', 2, 3, `rel(-.7-1.1*h(k),.32-.3*k,.12+.6*h(k),.2+1.6*h(k),0,.07+.1*k,.62)`),
  jalan('03', 3, 4, `tele(k,[4.6,21.2,.1],[4.2,21.4,.14],.72)`),
  jalan('04', 4, 5, `rel(-1.2+.3*k,.1-.2*k,.24,.8,0,.12,.78)`),
  jalan('05', 5, 6, `tele(k,[42.6,8.5,.4],[42.4,7,.35],.95)`),
  jalan('06', 6, 7.5, `rel(-1.35-.15*k,.35-.6*k,.17+.15*k,1,0,.26,.86)`),
  jalan('07', 7.5, 9, `tele(k,[7,16.9,.3],[-13,16.9,.32],2.05)`),
  jalan('08', 9, 10, `rel(1.05-.1*k,-.4+.75*k,.13,.0,0,.07,.62)`),
  jalan('09', 10, 11, `rel(-.42,0,.27,3,0,.12,.92)`),
  jalan('10', 11, 12.5, `tele(k,[12.4,-7,.3],[13,-7.2,.3],.9)`),
  jalan('11', 12.5, 14, `rel(-.95+.15*k,.72,.07,.05,.03,.09,.62)`),
  jalan('12', 14, 15, `tele(k,[44.5,-19,5.4],[34,-22,2.8],1.7)`),
  jalan('13', 15, 16, `tele(k,[7,-28.2,.12],[7,-28.2,.12],1.0,.07,.85)`),
  jalan('14', 16, 17, `const a=.35+2.3*h(k);rel(1.05*Math.cos(a),1.05*Math.sin(a),.2+.1*k,0,0,.05,.62)`),
  jalan('15', 17, 18.5, `tele(k,[-46.3,-13,.5],[-45.6,-12,.6],1.0)`),
  jalan('16', 18.5, 20, `rel(-1.7+.4*k,.6-1.2*h(k),.55-.25*k,.8,0,.12,.74)`),
  jalan('17', 20, 21, `tele(k,[-39,20.2,.3],[-38.8,20.4,.3],.95)`),
  jalan('18', 21, 22, `rel(1.35-.45*h(k),.3-.35*k,.075,0,0,.075,.6)`),
  lambat('19', 22, 24, 1489, .14, `const a=-.5-1.5*h(k);rel(1.25*Math.cos(a),1.25*Math.sin(a),.16+.12*k,0,0,-.04,.62)`),
  lambat('20', 24, 26, 1489+46, .2, `const a=-2.1-1.0*h(k);rel((1.3+.4*k)*Math.cos(a),(1.3+.4*k)*Math.sin(a),.24+.22*h(k),0,0,-.05,.64)`),
  diam('21', 26, 30, `const a=.75-.5*k;rel(1.25*Math.cos(a),1.25*Math.sin(a),.32,0,0,.0,.62)`, 9),
];
