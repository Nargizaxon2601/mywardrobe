// Kiyim SVG chizmalari va demo ma'lumotlar
(function(){
function shade(hex, amt){
  let c = hex.replace('#',''); if (c.length===3) c = c.split('').map(x=>x+x).join('');
  const n = parseInt(c,16);
  let r=(n>>16)+amt, g=((n>>8)&255)+amt, b=(n&255)+amt;
  r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); b=Math.max(0,Math.min(255,b));
  return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
}
const S = (body) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const SHAPES = {
  tshirt: c => S(`<path d="M32 14 L20 18 L6 34 L18 44 L24 38 L24 88 L76 88 L76 38 L82 44 L94 34 L80 18 L68 14 Q50 26 32 14Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M38 15 Q50 24 62 15" fill="none" stroke="${shade(c,-50)}" stroke-width="2"/>`),
  shirt: c => S(`<path d="M34 12 L20 18 L8 40 L18 46 L24 36 L24 90 L76 90 L76 36 L82 46 L92 40 L80 18 L66 12 L50 22Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M50 22 L42 12 M50 22 L58 12 M50 22 V90" stroke="${shade(c,-50)}" stroke-width="1.6"/><g fill="${shade(c,-60)}"><circle cx="50" cy="34" r="1.6"/><circle cx="50" cy="48" r="1.6"/><circle cx="50" cy="62" r="1.6"/><circle cx="50" cy="76" r="1.6"/></g>`),
  hoodie: c => S(`<path d="M36 16 Q50 2 64 16 L80 20 L94 60 L84 64 L76 44 L76 90 L24 90 L24 44 L16 64 L6 60 L20 20Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M38 18 Q50 34 62 18" fill="${shade(c,-30)}"/><path d="M34 66 H66 V80 H34Z" fill="none" stroke="${shade(c,-45)}" stroke-width="1.5"/><path d="M46 28 V42 M54 28 V42" stroke="#ddd" stroke-width="1.5"/>`),
  jacket: c => S(`<path d="M34 12 L18 18 L6 62 L16 66 L24 42 L24 92 L76 92 L76 42 L84 66 L94 62 L82 18 L66 12 L50 26Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M34 12 L44 30 L50 26 L56 30 L66 12" fill="${shade(c,-25)}"/><path d="M50 26 V92" stroke="${shade(c,-55)}" stroke-width="1.8"/><path d="M30 60 H42 M58 60 H70" stroke="${shade(c,-45)}" stroke-width="1.8"/>`),
  coat: c => S(`<path d="M34 8 L18 14 L6 70 L16 72 L24 40 L22 96 L78 96 L76 40 L84 72 L94 70 L82 14 L66 8 L50 30Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M34 8 L42 34 L50 30 L58 34 L66 8" fill="${shade(c,-25)}"/><path d="M50 30 V96" stroke="${shade(c,-55)}" stroke-width="1.8"/><g fill="${shade(c,-60)}"><circle cx="44" cy="50" r="2"/><circle cx="44" cy="66" r="2"/><circle cx="56" cy="50" r="2"/><circle cx="56" cy="66" r="2"/></g>`),
  pants: c => S(`<path d="M28 6 H72 L78 94 H56 L50 34 L44 94 H22Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M28 12 H72" stroke="${shade(c,-50)}" stroke-width="2"/><path d="M36 14 Q36 24 30 26 M64 14 Q64 24 70 26" fill="none" stroke="${shade(c,-45)}" stroke-width="1.2"/>`),
  cargo: c => S(`<path d="M28 6 H72 L78 94 H56 L50 34 L44 94 H22Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M28 12 H72" stroke="${shade(c,-50)}" stroke-width="2"/><rect x="24" y="48" width="14" height="16" rx="2" fill="${shade(c,-18)}" stroke="${shade(c,-45)}"/><rect x="62" y="48" width="14" height="16" rx="2" fill="${shade(c,-18)}" stroke="${shade(c,-45)}"/>`),
  jeans: c => S(`<path d="M28 6 H72 L78 94 H56 L50 34 L44 94 H22Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M28 12 H72" stroke="${shade(c,-50)}" stroke-width="2"/><path d="M36 14 Q36 24 30 26 M64 14 Q64 24 70 26 M50 12 V30" fill="none" stroke="#e0a95a" stroke-width="1.2" stroke-dasharray="2 2"/>`),
  skirt: c => S(`<path d="M32 14 H68 L84 82 Q50 92 16 82Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M32 20 H68" stroke="${shade(c,-50)}" stroke-width="2"/><path d="M42 22 L36 84 M58 22 L64 84 M50 22 V86" stroke="${shade(c,-25)}" stroke-width="1.2"/>`),
  dress: c => S(`<path d="M38 6 L36 16 Q30 22 32 36 L38 42 L18 92 Q50 98 82 92 L62 42 L68 36 Q70 22 64 16 L62 6 L56 6 Q50 14 44 6Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M36 42 H64" stroke="${shade(c,-50)}" stroke-width="2"/>`),
  sneakers: c => S(`<path d="M8 62 Q10 44 22 42 L38 40 Q46 52 58 52 L84 58 Q94 62 92 72 L92 76 H8Z" fill="${c}" stroke="${shade(c,-45)}" stroke-width="1.5"/><path d="M8 72 H92 V80 Q50 84 8 80Z" fill="${shade(c,-30)}"/><path d="M30 46 L36 54 M36 44 L42 52 M42 44 L48 52" stroke="${shade(c,-55)}" stroke-width="1.4"/>`),
  boots: c => S(`<path d="M24 10 H54 L56 56 L86 66 Q94 70 92 82 H22Z" fill="${c}" stroke="${shade(c,-45)}" stroke-width="1.5"/><path d="M22 82 H92 V90 H22Z" fill="${shade(c,-40)}"/>`),
  heels: c => S(`<path d="M10 70 Q20 40 40 44 L70 62 L88 60 Q92 66 86 72 L40 74 L30 74 L22 92 L18 92 L20 74Z" fill="${c}" stroke="${shade(c,-45)}" stroke-width="1.5"/>`),
  cap: c => S(`<path d="M18 62 Q18 26 50 26 Q82 26 82 62Z" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><path d="M50 62 Q76 60 96 70 Q76 74 50 70Z" fill="${shade(c,-25)}"/><circle cx="50" cy="26" r="3" fill="${shade(c,-40)}"/>`),
  bag: c => S(`<path d="M34 34 Q34 14 50 14 Q66 14 66 34" fill="none" stroke="${shade(c,-40)}" stroke-width="4"/><rect x="16" y="32" width="68" height="56" rx="10" fill="${c}" stroke="${shade(c,-40)}" stroke-width="1.5"/><rect x="44" y="46" width="12" height="7" rx="2" fill="#d4af37"/>`),
  watch: c => S(`<rect x="38" y="6" width="24" height="88" rx="8" fill="${c}"/><circle cx="50" cy="50" r="20" fill="#e5e7eb" stroke="#9ca3af" stroke-width="3"/><path d="M50 50 V38 M50 50 L58 54" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>`),
  glasses: c => S(`<circle cx="30" cy="52" r="16" fill="${shade(c,40)}" fill-opacity=".5" stroke="${c}" stroke-width="4"/><circle cx="70" cy="52" r="16" fill="${shade(c,40)}" fill-opacity=".5" stroke="${c}" stroke-width="4"/><path d="M46 50 Q50 44 54 50 M14 48 L4 40 M86 48 L96 40" stroke="${c}" stroke-width="4" fill="none"/>`)
};
window.svgOf = (item) => (SHAPES[item.type] || SHAPES.tshirt)(item.color);
window.shade = shade;

// tur -> 3D slot
window.SLOT_OF = { blazer:'outer', sweater:'top', bag:'acc', tshirt:'top', shirt:'top', hoodie:'top', jacket:'outer', coat:'outer', pants:'pants', cargo:'pants', jeans:'pants', skirt:'pants', dress:'pants', sneakers:'shoes', boots:'shoes', heels:'shoes' };
window.TYPE_CAT = { blazer:'outer', sweater:'tops', tshirt:'tops', hoodie:'tops', shirt:'shirts', jacket:'outer', coat:'outer', pants:'pants', cargo:'pants', jeans:'pants', skirt:'dress', dress:'dress', sneakers:'shoes', boots:'shoes', heels:'shoes', cap:'acc', bag:'acc', watch:'acc', glasses:'acc' };

const N = (uz,en,ru) => ({uz,en,ru});
window.DEMO_ITEMS = [
 {id:1, type:'tshirt', color:'#f5f5f5', photo:'assets/img/tee-white.jpg', name:N('Oq futbolka','White T-shirt','Белая футболка'), season:'all', style:'casual', wears:24, fav:true},
 {id:2, type:'jacket', color:'#15151d', photo:'assets/img/jacket-black.jpg', name:N('Qora kurtka','Black jacket','Чёрная куртка'), season:'autumn', style:'street', wears:15},
 {id:3, type:'hoodie', color:'#e8dcc4', photo:'assets/img/hoodie-beige.jpg', name:N('Bej xudi','Beige hoodie','Бежевое худи'), season:'spring', style:'casual', wears:12, fav:true},
 {id:4, type:'jacket', color:'#6b93c4', photo:'assets/img/jacket-denim.jpg', name:N('Jinsi kurtka','Denim jacket','Джинсовая куртка'), season:'spring', style:'street', wears:6},
 {id:5, type:'cargo', color:'#222431', photo:'assets/img/cargo-black.jpg', name:N('Qora kargo shim','Black cargo pants','Чёрные карго'), season:'all', style:'street', wears:19},
 {id:6, type:'jeans', color:'#4f7bb5', photo:'assets/img/jeans-blue.jpg', name:N('Ko‘k jinsi','Blue jeans','Синие джинсы'), season:'all', style:'casual', wears:18},
 {id:7, type:'cargo', color:'#e8dcc4', photo:'assets/img/pants-beige.jpg', name:N('Bej shim','Beige trousers','Бежевые брюки'), season:'summer', style:'casual', wears:9},
 {id:8, type:'sneakers', color:'#f8f8f8', photo:'assets/img/sneakers-white.jpg', name:N('Oq krossovka','White sneakers','Белые кроссовки'), season:'all', style:'casual', wears:30, fav:true},
 {id:9, type:'cap', color:'#15151d', photo:'assets/img/cap-black.jpg', name:N('Qora kepka','Black cap','Чёрная кепка'), season:'summer', style:'street', wears:4},
 {id:11, type:'blazer', g:'f', color:'#e8dcc4', photo:'assets/img/blazer-beige.jpg', name:N('Bej blazer','Beige blazer','Бежевый блейзер'), season:'spring', style:'formal', wears:14, fav:true},
 {id:12, type:'blazer', color:'#15151d', photo:'assets/img/blazer-black.jpg', name:N('Qora blazer','Black blazer','Чёрный блейзер'), season:'all', style:'formal', wears:8},
 {id:13, type:'shirt', color:'#f5f5f5', photo:'assets/img/shirt-white.jpg', name:N('Oq ko‘ylak','White shirt','Белая рубашка'), season:'all', style:'formal', wears:11},
 {id:14, type:'shirt', color:'#6b93c4', photo:'assets/img/shirt-blue.jpg', name:N('Havorang ko‘ylak','Light blue shirt','Голубая рубашка'), season:'all', style:'casual', wears:7},
 {id:15, type:'sweater', color:'#e8dcc4', photo:'assets/img/sweater-cream.jpg', name:N('Krem sviter','Cream sweater','Кремовый свитер'), season:'winter', style:'casual', wears:5},
 {id:16, type:'sweater', g:'f', color:'#f472b6', photo:'assets/img/sweater-pink.jpg', name:N('Pushti sviter','Pink sweater','Розовый свитер'), season:'autumn', style:'casual', wears:3},
 {id:17, type:'sweater', color:'#15151d', photo:'assets/img/sweater-stripe.jpg', name:N('Chiziqli sviter','Striped sweater','Свитер в полоску'), season:'autumn', style:'street', wears:6},
 {id:18, type:'sweater', color:'#3b2a20', photo:'assets/img/sweater-brown.jpg', name:N('Jigarrang sviter','Brown sweater','Коричневый свитер'), season:'winter', style:'casual', wears:0},
 {id:19, type:'tshirt', g:'f', color:'#f5f5f5', photo:'assets/img/tee-fitted.jpg', name:N('Oq futbolka (ayollar)','White tee (women)','Белая футболка (жен.)'), season:'all', style:'casual', wears:16},
 {id:20, type:'pants', g:'f', color:'#e8dcc4', photo:'assets/img/trousers-beige.jpg', name:N('Bej keng shim','Beige wide trousers','Бежевые широкие брюки'), season:'all', style:'formal', wears:10},
 {id:21, type:'sneakers', g:'f', color:'#f8f8f8', photo:'assets/img/sneakers-women.jpg', name:N('Oq kedalar','White trainers','Белые кеды'), season:'all', style:'casual', wears:12},
 {id:22, type:'bag', g:'f', color:'#e8dcc4', photo:'assets/img/bag-cream.jpg', name:N('Krem sumka','Cream bag','Кремовая сумка'), season:'all', style:'formal', wears:9}
];
window.COLORS = [
 {hex:'#f5f5f5',n:N('Oq','White','Белый')},{hex:'#15151d',n:N('Qora','Black','Чёрный')},{hex:'#e8dcc4',n:N('Bej','Beige','Бежевый')},
 {hex:'#4f7bb5',n:N('Ko‘k','Blue','Синий')},{hex:'#9ca3af',n:N('Kulrang','Grey','Серый')},{hex:'#3b2a20',n:N('Jigarrang','Brown','Коричневый')},
 {hex:'#7c3aed',n:N('Binafsha','Purple','Фиолетовый')},{hex:'#dc2626',n:N('Qizil','Red','Красный')},{hex:'#16a34a',n:N('Yashil','Green','Зелёный')},{hex:'#f472b6',n:N('Pushti','Pink','Розовый')}
];
})();
