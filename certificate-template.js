// O PDF oficial de duas páginas é preservado na íntegra.
// Uma única personalização produz o arquivo final; as segundas vias usam o PDF arquivado.
const IVORY={r:251/255,g:247/255,b:238/255};
const DARK={r:37/255,g:34/255,b:28/255};
const GOLD={r:123/255,g:82/255,b:23/255};
const surfaceNames={
 TG01:['Tela','Blindagem frontal'],
 TG02:['Tela e traseira','Blindagem frontal e traseira'],
 TG03:['Tela e lentes das câmeras','Blindagem frontal e câmeras'],
 TG04:['Tela, traseira e lentes das câmeras','Blindagem completa'],
 CT01:['Tela','Cortesia — Blindagem frontal'],
 CT02:['Tela e traseira','Cortesia — Frente e traseira'],
 CT03:['Tela e lentes das câmeras','Cortesia — Frente e câmeras'],
 CT04:['Tela, traseira e lentes das câmeras','Cortesia — Blindagem completa']
};
const clean=s=>String(s??'').trim();
const formattedDate=raw=>{const s=clean(raw).slice(0,10);return /^\d{4}-\d\d-\d\d$/.test(s)?s.slice(8)+'/'+s.slice(5,7)+'/'+s.slice(0,4):s||'Não informada';};
export const officialTemplateHashes=new Set([
 '8e155ff8763feed149f9e7ba4fc61f9459ca678625516283c13b40039ce7ca97', // documento oficial original
 '761b4a257de5719e74ce8a4dc8260046b1662ce9ec28714b84966586221ab29f'  // copia otimizada de fallback
]);
export const certificateFilename=row=>'Certificado_Tauron_Glass_'+clean(row.numero).replace(/[^A-Za-z0-9_-]/g,'_')+'.pdf';
export async function verifyOfficialTemplate(bytes){
 const PDF=window.PDFLib;if(!PDF)throw Error('Biblioteca do modelo PDF não carregou. Atualize a página.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
 if(!officialTemplateHashes.has(hash))throw Error('Falha na integridade do modelo oficial embutido no aplicativo.');
 const doc=await PDF.PDFDocument.load(bytes);
 if(doc.getPageCount()!==2)throw Error('O modelo oficial precisa ter duas páginas.');
 return true;
}
export async function populateOfficialPdf(templateBytes,row){
 if(row?.situacao!=='ATIVO'||!row?.numero||!row?.dados_emissao)throw Error('Certificado não está ativo ou não possui dados de emissão.');
 const PDF=window.PDFLib;if(!PDF)throw Error('Biblioteca de personalização de PDF indisponível.');
 const doc=await PDF.PDFDocument.load(templateBytes);
 if(doc.getPageCount()!==2)throw Error('O modelo cadastrado deve ter duas páginas.');
 const page=doc.getPage(0),term=doc.getPage(1),height=page.getHeight();
 const helvetica=await doc.embedFont(PDF.StandardFonts.Helvetica);
 const bold=await doc.embedFont(PDF.StandardFonts.HelveticaBold);
 const italic=await doc.embedFont(PDF.StandardFonts.TimesRomanItalic);
 const color=PDF.rgb(DARK.r,DARK.g,DARK.b),gold=PDF.rgb(GOLD.r,GOLD.g,GOLD.b),paper=PDF.rgb(IVORY.r,IVORY.g,IVORY.b);
 const d=row.dados_emissao;
 const fit=(font,text,max,size,min=8)=>{let s=size;while(s>min&&font.widthOfTextAtSize(text,s)>max)s-=.4;return s;};
 function overwrite(x,top,w,h,text,font=helvetica,size=13,colorNow=color,center=false){
  page.drawRectangle({x,y:height-top-h,width:w,height:h,color:paper});
  const t=clean(text)||'Não informado';
  const fontSize=fit(font,t,w-5,size);
  const targetX=center?x+(w-font.widthOfTextAtSize(t,fontSize))/2:x+2;
  page.drawText(t,{x:targetX,y:height-top-h+4.5,size:fontSize,font,color:colorNow});
 }
 overwrite(218,313,159,26,'Nº '+row.numero,bold,12,gold,true);
 overwrite(56,438,230,21,d.nome||row.cliente_nome);
 overwrite(301,438,220,21,d.telefone||row.cliente_telefone);
 overwrite(56,483,230,21,(d.fabricante||row.fabricante||'')+' '+(d.modelo||row.modelo||''));
 overwrite(301,483,220,21,d.identificador||'Não informado');
 overwrite(56,529,460,21,surfaceNames[d.pacote||row.pacote]?.[0]||'Conforme aplicação');
 overwrite(56,574,232,21,formattedDate(d.data_aplicacao||row.data_aplicacao));
 overwrite(56,620,232,21,formattedDate(d.garantia_ate||row.garantia_ate));
 overwrite(301,620,220,21,surfaceNames[d.pacote||row.pacote]?.[1]||d.pacote);
 overwrite(175,672,245,28,d.tecnico||row.tecnico||'Gustavo Ramalho',italic,18,color,true);
 // A arte-base contém uma legenda exclusivamente ilustrativa próxima ao rodapé
 // da primeira página. Cobrir apenas essa linha, preservando os termos e campos.
 // Posição conferida no content stream do PDF oficial (y≈112 pt).
 page.drawRectangle({x:195,y:106,width:335,height:19,color:paper});
 // A segunda página mantém todos os termos e a mesma numeração da primeira.
 term.drawRectangle({x:469,y:term.getHeight()-48,width:92,height:19,color:paper});
 const label='Nº '+row.numero;
 const size=8.3;
 term.drawText(label,{x:term.getWidth()-51-bold.widthOfTextAtSize(label,size),y:term.getHeight()-44,size,font:bold,color:gold});
 return doc.save({useObjectStreams:true});
}
