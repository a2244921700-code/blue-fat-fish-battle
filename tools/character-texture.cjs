// 仅用于离线构建。FFmpeg 解码和编码 RGB PNG，游戏运行时无额外依赖。
'use strict';
const {spawnSync}=require('node:child_process');
const MAX=1024;
function transcode(input,args) {
 const r=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin',...args],{
  input,windowsHide:true,maxBuffer:96*1024*1024
 });
 if(r.error)throw r.error;
 if(r.status!==0||!r.stdout.length)throw Error('PNG 转换失败 '+r.stderr.toString());
 return r.stdout;
}
const linear=Float64Array.from({length:256},(_,i)=>{
 const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
});
function srgb(c){return Math.round(255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055));}
function encodeAxis(x){return Math.max(0,Math.min(255,Math.round((x+1)*127.5)));}
function resize(png,normal){
 // 本批 GLB 的贴图均为正方形 RGB8。其他格式不能直接丢弃透明度或改变宽高比。
 if(png.readUInt32BE(0)!==0x89504e47||png.toString('ascii',12,16)!=='IHDR')throw Error('贴图必须内嵌 PNG');
 const size=png.readUInt32BE(16);
 if(size!==png.readUInt32BE(20)||png[24]!==8||png[25]!==2)throw Error('需要正方形 RGB8 PNG');
 if(size<=MAX)return png;
 const factor=size/MAX;
 if(!Number.isInteger(factor))throw Error('贴图边长须为 1024 的整数倍');
 const pixels=transcode(png,['-f','image2pipe','-c:v','png','-i','pipe:0','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1']);
 if(pixels.length!==size*size*3)throw Error('贴图解码尺寸错误');
 const result=Buffer.alloc(MAX*MAX*3),area=factor*factor;
 let k=0;
 for(let y=0;y<size;y+=factor)for(let x=0;x<size;x+=factor){
  let r=0,g=0,b=0;
  for(let row=0;row<factor;row++){
   let i=((y+row)*size+x)*3;
   for(let col=0;col<factor;col++,i+=3){
    if(normal){r+=pixels[i]-127.5;g+=pixels[i+1]-127.5;b+=pixels[i+2]-127.5;}
    else{r+=linear[pixels[i]];g+=linear[pixels[i+1]];b+=linear[pixels[i+2]];}
   }
  }
  if(normal){
   // 切线空间中求平均方向后归一化，避免细节降采样后亮暗偏移。
   const length=Math.sqrt(r*r+g*g+b*b);
   result[k++]=length?encodeAxis(r/length):128;
   result[k++]=length?encodeAxis(g/length):128;
   result[k++]=length?encodeAxis(b/length):255;
  }else{
   result[k++]=srgb(r/area);result[k++]=srgb(g/area);result[k++]=srgb(b/area);
  }
 }
 const out=transcode(result,['-f','rawvideo','-pix_fmt','rgb24','-s',MAX+'x'+MAX,'-i','pipe:0','-frames:v','1','-c:v','png','-compression_level','9','-pred','mixed','-f','image2pipe','pipe:1']);
 if(out.readUInt32BE(16)!==MAX||out.readUInt32BE(20)!==MAX)throw Error('贴图写出尺寸错误');
 return out;
}
module.exports={resize,MAX};
