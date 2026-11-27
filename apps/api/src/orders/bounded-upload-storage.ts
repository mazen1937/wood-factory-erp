import { PayloadTooLargeException } from '@nestjs/common';

/** Enforce the existing aggregate limit while streaming, before buffering the whole request. */
export function boundedUploadStorage(maxBytes:number) {
  const budget=Symbol('uploadedBytes');
  return {
    _handleFile(req:any,file:any,callback:(error:any,result?:any)=>void) {
      let chunks:Buffer[]=[],size=0,done=false;
      const finish=(error?:Error)=>{
        if(done)return;done=true;
        if(error){chunks=[];callback(error);}
        else {const buffer=Buffer.concat(chunks,size);chunks=[];callback(null,{buffer,size});}
      };
      file.stream.on('data',(chunk:Buffer)=>{
        if(done)return;
        req[budget]=(req[budget]??0)+chunk.length;
        if(req[budget]>maxBytes){finish(new PayloadTooLargeException('Attachments exceed the aggregate upload limit.'));return;}
        size+=chunk.length;chunks.push(chunk);
      });
      file.stream.once('error',finish);
      file.stream.once('end',()=>finish());
    },
    _removeFile(_req:any,file:any,callback:(error:null)=>void){delete file.buffer;callback(null);},
  };
}
