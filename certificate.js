import { certificateLogo } from './certificate-logo.js?v=03';

const C={ivory:[250,247,239],ink:[37,34,28],gold:[167,123,46],light:[232,224,205],gray:[107,102,94]};
const packages={
TG01:['Tela','Blindagem frontal'],
TG02:['Tela e traseira','Blindagem frontal e traseira'],
TG03:['Tela e lentes das câmeras','Blindagem frontal e câmeras'],
TG04:['Tela, traseira e lentes das câmeras','Blindagem completa']
};
const contact='(66) 99234-9820';
const ptext=v=>String(v??'').trim()||'Não informado';
function datePt(raw){
 if(!raw)return 'Não informada';
 const s=String(raw).slice(0,10);
 if(!/^\d{4}-\d\d-\d\d$/.test(s))return s;
 return s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4);
}
function label(pdf,str,x,y){pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(...C.gold);pdf.text(str.toUpperCase(),x,y);}
function value(pdf,str,x,y,max=80){pdf.setFont('helvetica','normal');pdf.setFontSize(10.4);pdf.setTextColor(...C.ink);const lines=pdf.splitTextToSize(ptext(str),max);pdf.text(lines.slice(0,2),x,y);}
function line(pdf,x,y,w){pdf.setDrawColor(...C.light);pdf.setLineWidth(.3);pdf.line(x,y,x+w,y);}
function ivory(pdf){pdf.setFillColor(...C.ivory);pdf.rect(0,0,210,297,'F');}
function watermark(pdf){pdf.setTextColor(184,150,91);pdf.setFont('helvetica','bold');pdf.setFontSize(9.3);pdf.text('HOMOLOGAÇÃO • SEM VALIDADE COMERCIAL',105,275,{align:'center'});}
function footer(pdf,n){line(pdf,18,283,174);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(...C.gray);pdf.text('TAURON GLASS  |  Atendimento: '+contact,18,289);pdf.text(n+'/2',193,289,{align:'right'});}
function paragraph(pdf,text,x,y,width,size=9,leading=4.45){
 pdf.setFont('helvetica','normal');pdf.setFontSize(size);pdf.setTextColor(...C.ink);
 const lines=pdf.splitTextToSize(text,width);pdf.text(lines,x,y,{lineHeightFactor:1.25});
 return y+lines.length*leading;
}
function smallTitle(pdf,text,x,y){pdf.setFont('helvetica','bold');pdf.setFontSize(9.4);pdf.setTextColor(...C.gold);pdf.text(text,x,y);}
function bullets(pdf,lines,x,y,w,sz=8.3){
 for(const l of lines){y=paragraph(pdf,'- '+l,x,y,w,sz,3.8)+1.2;}
 return y;
}
// O JPEG oficial tem um retangulo preto externo ao escudo. Transformamos
// somente esse fundo externo em transparencia, sem alterar o preto interno.
// A silhueta e calculada linha a linha pelas bordas visiveis douradas/prateadas.
let logoSemFundoPromise;
function logoSemFundo(){
 if(!logoSemFundoPromise){
  logoSemFundoPromise=new Promise((resolve,reject)=>{
   const img=new Image();
   img.onload=()=>{
    try{
     const canvas=document.createElement('canvas');
     canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     if(!ctx)throw Error('Canvas indisponivel');
     ctx.drawImage(img,0,0);
     const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
     const pixels=frame.data,w=canvas.width,h=canvas.height;
     // O arquivo JPEG possui preto opaco nas bordas. O limite visivel
     // dourado/prateado do emblema e calculado por linha; apenas a area
     // entre os extremos do emblema fica opaca. O preto interno permanece.
     // Esta extracao foi comparada contra o PNG RGBA oficial aprovado.
     let alphaCount=0,transparentCount=0;
     for(let y=0;y<h;y++){
      let left=w,right=-1;
      for(let x=0;x<w;x++){
       const k=(y*w+x)*4;
       if(Math.max(pixels[k],pixels[k+1],pixels[k+2])>=105){
        if(x<left)left=x;
        if(x>right)right=x;
       }
      }
      // Margem de 1px para nao cortar as bordas do escudo.
      left=Math.max(0,left-1);
      right=Math.min(w-1,right+1);
      for(let x=0;x<w;x++){
       const k=(y*w+x)*4;
       if(right<left||x<left||x>right){
        pixels[k+3]=0;
        transparentCount++;
       }else{
        pixels[k+3]=255;
        alphaCount++;
       }
      }
     }
     // Nao aceitar um logotipo que ainda seja um retangulo opaco.
     if(transparentCount<w*h/5||alphaCount<w*h/10 ||
        pixels[3]!==0||pixels[(w-1)*4+3]!==0){
      throw Error('Falha ao remover o fundo externo do logotipo');
     }
     ctx.putImageData(frame,0,0);
     resolve(canvas.toDataURL('image/png'));
    }catch(e){reject(e);}
   };
   img.onerror=()=>reject(Error('Nao foi possivel carregar o logotipo Tauron Glass'));
   img.src=certificateLogo;
  });
 }
 return logoSemFundoPromise;
}
async function placeOfficialLogo(pdf,centerX,topY,maxWidth,maxHeight){
 const png=await logoSemFundo();
 const image=pdf.getImageProperties(png);
 if(image.fileType!=='PNG')throw Error('O logotipo deve ser PNG transparente');
 const scale=Math.min(maxWidth/image.width,maxHeight/image.height);
 const width=image.width*scale,height=image.height*scale;
 pdf.addImage(png,'PNG',centerX-width/2,topY,width,height);
}
export function certificateFilename(row){return 'Tauron_Glass_'+ptext(row?.numero).replace(/[^A-Za-z0-9_-]/g,'_')+'_HOMOLOGACAO.pdf';}
export async function certificatePdf(row){
 const ctor=window.jspdf?.jsPDF;
 if(!ctor)throw Error('Biblioteca PDF indisponível. Verifique conexão à internet e recarregue o aplicativo.');
 if(!row?.numero||!row?.dados_emissao||row.situacao!=='ATIVO')throw Error('Certificado inexistente ou atendimento cancelado.');
 const d=row.dados_emissao;
 const pdf=new ctor({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 pdf.setProperties({title:'Tauron Glass - '+row.numero,subject:'Certificado ilustrativo de homologação - logo sem fundo V0.7.5',author:'Tauron Glass'});
 ivory(pdf);
 await placeOfficialLogo(pdf,105,11,35,35);
 pdf.setFont('helvetica','italic');pdf.setFontSize(10);pdf.setTextColor(...C.gold);
 pdf.text('Uma força da natureza.',105,54,{align:'center'});
 pdf.setTextColor(...C.ink);pdf.setFont('helvetica','bold');pdf.setFontSize(17);
 pdf.text('CERTIFICADO DE APLICAÇÃO',105,64,{align:'center'});
 pdf.setFontSize(12);pdf.setTextColor(...C.gold);pdf.text('Nº '+row.numero,105,72,{align:'center'});
 line(pdf,18,77,174);
 pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(...C.gray);
 pdf.text('Parabéns por escolher a proteção invisível Tauron Glass!',105,84,{align:'center'});
 pdf.text('Seu aparelho agora conta com uma proteção inspirada',105,90,{align:'center'});
 pdf.text('na força e na resistência de um touro.',105,96,{align:'center'});
 const name=d.nome||row.cliente_nome;
 const phone=d.telefone||row.cliente_telefone;
 label(pdf,'Titular',20,112);value(pdf,name,20,119,108);
 label(pdf,'Telefone',139,112);value(pdf,phone,139,119,49);
 line(pdf,18,124,174);
 label(pdf,'Aparelho',20,133);value(pdf,ptext(d.fabricante||row.fabricante)+' '+ptext(d.modelo||row.modelo),20,141,112);
 label(pdf,d.tipo_identificador||'Identificação',139,133);
 value(pdf,d.identificador||'Não informada',139,141,52);
 line(pdf,18,147,174);
 label(pdf,'Superfícies tratadas',20,156);value(pdf,packages[d.pacote||row.pacote]?.[0]||'Conforme serviço',20,164,165);
 line(pdf,18,170,174);
 label(pdf,'Data da aplicação',20,179);value(pdf,datePt(d.data_aplicacao||row.data_aplicacao),20,187);
 label(pdf,'Garantia da aplicação',139,179);value(pdf,'6 meses',139,187);
 line(pdf,18,193,174);
 label(pdf,'Válida até',20,202);value(pdf,datePt(d.garantia_ate||row.garantia_ate),20,210);
 label(pdf,'Serviço',111,202);value(pdf,packages[d.pacote||row.pacote]?.[1]||d.pacote,111,210,78);
 line(pdf,18,217,174);
 label(pdf,'Cor',20,226);value(pdf,d.cor||row.cor||'Não informada',20,233,72);
 label(pdf,'Características',104,226);value(pdf,d.caracteristicas||row.caracteristicas||'Não informadas',104,233,83);
 pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.setTextColor(...C.ink);
 pdf.text(ptext(d.tecnico||row.tecnico),105,252,{align:'center'});
 pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(...C.gray);pdf.text('TÉCNICO RESPONSÁVEL',105,257,{align:'center'});
 watermark(pdf);footer(pdf,1);

 pdf.addPage();ivory(pdf);
 await placeOfficialLogo(pdf,105,7,20,20);
 pdf.setFont('helvetica','normal');pdf.setFontSize(8.3);pdf.setTextColor(...C.gray);pdf.text('Nº '+row.numero,192,15,{align:'right'});
 pdf.setFont('helvetica','bold');pdf.setFontSize(16);pdf.setTextColor(...C.ink);pdf.text('TERMO DE GARANTIA',105,36,{align:'center'});
 pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(...C.gold);pdf.text('Proteção invisível | Garantia de 6 meses',105,43,{align:'center'});
 line(pdf,18,48,174);
 smallTitle(pdf,'01 | A TECNOLOGIA',19,57);
 paragraph(pdf,'A proteção Tauron Glass é uma tecnologia internacional de proteção invisível para telas de eletrônicos: uma solução líquida e transparente, aplicada à mão sobre as superfícies de vidro, que cura e se fixa sobre elas. Ela preserva a aparência, o brilho e o toque originais do aparelho e recebe o desgaste do uso diário antes do vidro original. Não é aplicada em metal. O aparelho não é aberto nem desmontado: toda a aplicação é externa e não afeta a garantia do fabricante.',19,64,172,8.8,4.15);
 smallTitle(pdf,'02 | CUIDADOS',19,98);smallTitle(pdf,'03 | LIMITES DA PROTEÇÃO',111,98);
 bullets(pdf,[
 'Durante as primeiras 72 horas, evite molhar, limpar ou esfregar as áreas tratadas.',
 'Use pano macio de microfibra, seco ou ligeiramente úmido.',
 'Não utilize solventes, álcool concentrado, limpa-vidros ou materiais abrasivos.',
 'Capas e películas podem ser utilizadas normalmente.',
 'A substituição de uma peça tratada exige nova aplicação nessa peça.',
 'Ao término da garantia, recomenda-se avaliar a necessidade de reaplicação.'
 ],19,105,84,8.05);
 bullets(pdf,[
 'A camada não torna o vidro inquebrável nem evita danos causados por quedas, impactos, pressão ou torção.',
 'Não substitui seguro ou garantia do fabricante.',
 'Não elimina riscos, trincas ou marcas já existentes.',
 'A proteção sofre desgaste gradual com o uso e a limpeza.'
 ],111,105,79,8.05);
 line(pdf,18,158,174);
 smallTitle(pdf,'04 | GARANTIA DA APLICAÇÃO',19,166);
 paragraph(pdf,'A Tauron Glass oferece garantia contratual de 6 meses sobre o serviço de aplicação, contados da data indicada neste certificado. Em caso de falha de aplicação durante o uso normal, a área afetada será avaliada e, confirmada a cobertura, reaplicada sem custo. A garantia não é um seguro do aparelho.',19,174,172,8.6,4.1);
 smallTitle(pdf,'O QUE A GARANTIA COBRE',19,196);smallTitle(pdf,'O QUE A GARANTIA NÃO COBRE',111,196);
 bullets(pdf,[
 'Descolamento da camada em condições normais de uso.',
 'Manchas, bolhas ou alteração de transparência causadas pela aplicação.',
 'Avaliação e reaplicação da região afetada, sem cobrança.'
 ],19,203,84,7.9);
 bullets(pdf,[
 'Vidro quebrado, trincado ou lascado por impacto, queda, pressão ou torção.',
 'Danos internos ou externos ao aparelho e defeitos de fabricação não relacionados ao serviço.',
 'Uso inadequado, abrasivos, solventes, álcool concentrado ou calor excessivo.',
 'Remoção da camada por reparos ou troca de peças.',
 'Marcas anteriores e desgaste natural.'
 ],111,203,79,7.9);
 smallTitle(pdf,'COMO ACIONAR A GARANTIA',19,246);
 paragraph(pdf,'Envie pelo WhatsApp '+contact+' o número do certificado e fotos da área afetada para avaliação e agendamento da revisão.',19,252,172,8.4,3.7);
 paragraph(pdf,'A garantia contratual complementa a garantia legal prevista no Código de Defesa do Consumidor. As exclusões acima não restringem direitos legais nem afastam a responsabilidade por danos decorrentes do serviço.',19,265,172,7.4,3.2);
 // Marca d'água discreta em ambas as páginas e identificação permanente do ambiente.
 pdf.setFont('helvetica','bold');pdf.setFontSize(7.2);pdf.setTextColor(...C.gold);pdf.text('HOMOLOGAÇÃO | SEM VALIDADE COMERCIAL',105,280,{align:'center'});
 footer(pdf,2);
 return pdf;
}
