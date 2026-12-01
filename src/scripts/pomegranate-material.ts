/** Wet seed regions in source-photo coordinates; rind, stone, leaves stay comparatively matte. */
export function createSeedMaterial() {
 const canvas = document.createElement('canvas');
 canvas.width = 768;
 canvas.height = 512;
 const context = canvas.getContext('2d');
 if (!context) throw new Error('Cannot create pomegranate material map');
 context.fillStyle = '#000';
 context.fillRect(0, 0, canvas.width, canvas.height);
 context.scale(.5, .5);
 context.filter = 'blur(2px)';
 context.fillStyle = '#fff';
 const contours = [
  [[1104,520],[1084,487],[1086,451],[1103,406],[1126,366],[1152,333],[1191,312],[1224,303],[1243,321],[1253,355],[1245,389],[1256,421],[1244,459],[1213,481],[1195,516],[1149,530]],
  [[1238,472],[1257,436],[1277,404],[1304,378],[1338,356],[1363,352],[1381,373],[1384,410],[1373,454],[1362,495],[1341,539],[1311,575],[1275,601],[1246,610],[1224,590],[1211,565],[1219,531]],
  [[876,494],[911,508],[947,491],[982,487],[1010,509],[1025,531],[1053,519],[1081,538],[1093,554],[1125,562],[1140,588],[1136,614],[1109,638],[1078,657],[1041,662],[1013,648],[984,650],[954,642],[932,625],[913,603],[894,594],[880,563],[870,532]],
 ];
 context.beginPath();
 for (const [first, ...points] of contours) {
  context.moveTo(first[0], first[1]);
  for (const [x, y] of points) context.lineTo(x, y);
  context.closePath();
 }
 context.fill();
 return canvas;
}
