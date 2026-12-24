// stampa.js · LA STAMPA VIVA dei manifesti Flames
// Un filmato (colore nella metà sopra, sagoma bianca nella metà sotto) diventa inchiostro nero, rosso e carta con la grana, su fondo pieno. È la ricetta approvata su Fede Salva (domande/strumenti/stampa/stampa.py) rifatta nello shader.
// Una striscia strappata lascia vedere sotto il filmato a colori veri. Volti mai toccati: solo tinta, contrasto, grana e scontorno.
//
//   const s = creaStampa(tela, { clip: 'loro', base: '…/manifesti/clip/', fondo: 'rosso', posa: (W, H) => [{ x, y, h }, …] })
//   s.accendi()   s.spegni()   s.vai(secondi)   s.pausa()   s.disegna()   s.distruggi()      s.striscia = { y, apertura, pendenza, avanza }      → tutto in nota.md
//
// Safari: mai pow() di un numero negativo, mai radici o logaritmi di negativi (danno NaN, cioè nero, solo sull'iPhone vero). Mai testo dentro la tela.

const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const CAPO = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
`;

/* sfocatura della luce del filmato, prima in orizzontale poi in verticale: serve alla maschera di contrasto */
const SFOCA = CAPO + `uniform sampler2D t;uniform vec2 d,R;uniform float Y,M;
void main(){vec2 u=gl_FragCoord.xy/R;u.y*=Y;float s=0.,w=0.;for(int i=-8;i<=8;i++){float q=float(i)*.36,k=exp(-.5*q*q);vec2 p=u+d*q;p.y=clamp(p.y,0.,M);vec3 c=textureLod(t,p,0.).rgb;s+=k*(Y<.9?dot(c,vec3(.299,.587,.114)):c.r);w+=k;}o=vec4(s/w);}`;

/* i toni della stampa: luce, maschera di contrasto 130%, esposizione, curva .62. Nel verde la sagoma */
const TONO = CAPO + `uniform sampler2D film,sf;uniform vec2 R,L,U;uniform float X,F;
float lu(vec2 p){return dot(textureLod(film,p,0.).rgb,vec3(.299,.587,.114));}
void main(){vec2 u=gl_FragCoord.xy/R,e=vec2(.95,.475)/R;float m=.75/R.y;vec2 p=vec2(u.x,min(u.y*.5,.5-m)),q=vec2(u.x,max(.5+u.y*.5,.5+m)),n=vec2(e.x,-e.y);
 float a=lu(p)*.34+.165*(lu(p+e)+lu(p-e)+lu(p+n)+lu(p-n)),d=a-textureLod(sf,u,0.).r;
 float s=a+d*F*smoothstep(.003,.011,abs(d)),g=pow(clamp(s*(u.x<X?L.x:L.y),.0005,1.),u.x<X?U.x:U.y);
 float k=textureLod(film,q,0.).g*.34+.165*(textureLod(film,q+e,0.).g+textureLod(film,q-e,0.).g+textureLod(film,q+n,0.).g+textureLod(film,q-n,0.).g);
 o=vec4(g,k,0.,1.);}`;

/* il fondo pieno con le linee di calore del sito Flames: partono dalle bocche e si piegano sotto la mano */
const FONDO = CAPO + `uniform vec2 R,M,B0,B1;uniform float T,V;uniform vec3 C,SCU,HOT;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.5;}return v;}
void main(){vec2 q=gl_FragCoord.xy/R.y,d=q-M;q+=d*.28*exp(-dot(d,d)*18.);float r0=length((q-B0)*vec2(.82,1.18)),r1=length((q-B1)*vec2(.82,1.18)),r=B1.x<-9.?r0:-log(exp(-6.*r0)+exp(-6.*r1))/6.;r=max(r,.0);
 float c=r*7.5+fbm(q*2.1+vec2(T*.018,T*.035))*3.4-T*.10-V*1.6,ln=1.-smoothstep(.035,.085,abs(fract(c)-.5));
 float a=ln*(.22+.78*smoothstep(.40,.66,fbm(q*1.25+vec2(-T*.02,9.))))*smoothstep(.05,.22,r)*(1.-.45*smoothstep(.7,1.9,r));
 vec3 k=mix(C,SCU,a*.92);k=mix(k,HOT,ln*max(exp(-dot(d,d)*26.)*.8,V*.75*exp(-pow(abs((r-(1.-V)*1.7)/.16),2.))));o=vec4(k,1.);}`;

const STAMPA = CAPO + `uniform vec2 R,D,BM,SA;uniform vec4 P[2],F[2],S,FA,FB,Q;uniform vec3 N,LV,GO;uniform float K,E,G,GK,FO,SO,VE,QF;uniform sampler2D film,tono,fondo,caso;
float h(float i,float s){return texelFetch(caso,ivec2(int(i)&255,int(s)&255),0).r;}
float onda(float x,float s){float i=floor(x),f=fract(x),j=floor(s),g=fract(s);f=f*f*(3.-2.*f);g=g*g*(3.-2.*g);return mix(mix(h(i,j),h(i+1.,j),f),mix(h(i,j+1.),h(i+1.,j+1.),f),g)*2.-1.;}
float bordo(float x,float s){return 7.5*onda(x/118.,s)+3.4*onda(x/36.,s+31.)+1.9*onda(x/10.7,s+67.)+1.*onda(x/3.6,s+103.);}
float fibra(float x,float s){float q=.5+.5*onda(x/83.,s+139.);return 1.4+9.*q*q+2.8*abs(onda(x/7.7,s+151.))+1.3*abs(onda(x/2.1,s+163.));}
vec3 rampa(float g){vec3 c=mix(vec3(14.,11.,10.),vec3(21.,12.,11.),clamp(g/.30,0.,1.));c=mix(c,vec3(74.,20.,16.),clamp((g-.30)/.13,0.,1.));c=mix(c,vec3(194.,47.,34.),clamp((g-.43)/.17,0.,1.));c=mix(c,vec3(238.,90.,62.),clamp((g-.60)/.22,0.,1.));c=mix(c,vec3(246.,185.,162.),clamp((g-.82)/.11,0.,1.));return mix(c,vec3(239.,232.,226.),clamp((g-.93)/.07,0.,1.))/255.;}
vec2 dato(vec2 p,vec2 a,vec2 b){p=clamp(p,a,b)-.5;vec2 f=fract(p),n=floor(p),f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g0=w0+w1,g1=1.-g0,q=n+w1/g0-.5,r=n+w3/g1+1.5;
 return mix(mix(textureLod(tono,r/D,0.).rg,textureLod(tono,vec2(q.x,r.y)/D,0.).rg,g0.x),mix(textureLod(tono,vec2(r.x,q.y)/D,0.).rg,textureLod(tono,q/D,0.).rg,g0.x),g0.y);}
vec3 nitida(vec2 p,vec2 a,vec2 b){vec2 Q=D*vec2(1.,2.);p=clamp(p,a,b);vec2 c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,t0=(c-1.)/Q,t3=(c+2.)/Q,t=(c+w2/w)/Q;
 vec4 s=vec4(textureLod(film,vec2(t.x,t0.y),0.).rgb,1.)*(w.x*w0.y)+vec4(textureLod(film,vec2(t0.x,t.y),0.).rgb,1.)*(w0.x*w.y)+vec4(textureLod(film,t,0.).rgb,1.)*(w.x*w.y)+vec4(textureLod(film,vec2(t3.x,t.y),0.).rgb,1.)*(w3.x*w.y)+vec4(textureLod(film,vec2(t.x,t3.y),0.).rgb,1.)*(w.x*w3.y);return clamp(s.rgb/s.a,0.,1.);}
bool cella(int i,vec2 x,out vec2 v,out vec2 a,out vec2 b){vec4 p=P[i],f=F[i];if(p.z<1.)return false;vec2 u=(x-p.xy)/p.zw;v=(f.xy+u*f.zw)*D;a=max(f.xy,vec2(0.))*D;b=min(f.xy+f.zw,vec2(1.))*D;return v.x>a.x&&v.y>a.y&&v.x<b.x&&v.y<b.y;}
float seme(vec2 p){return textureLod(caso,p/256.,0.).r;}
/* verso i piedi l'inchiostro finisce, a strisce, come un rullo quasi asciutto */
float finisce(float t,vec2 x){if(t<=Q.x)return 1.;if(t>=max(QF,Q.x+.001))return 0.;float n=.46*(onda(x.x/8.,211.)*.5+.5)+.30*seme(vec2(x.x*.55,x.y*.07))+.24*seme(x*.62);return 1.-smoothstep(n-.10,n+.10,(t-Q.x)/max(QF-Q.x,.001)*1.12);}
float buio(vec2 x){return mix(1.,Q.w,smoothstep(Q.y,Q.z,x.y));}
vec4 stampa(vec2 x){vec4 c=vec4(0.);vec2 v,a,b;if(FO>.5){c=vec4(textureLod(fondo,x*K/R,0.).rgb,1.);c.rgb*=1.+(textureLod(caso,(floor(x*K*.6)+.5+SA.yx)/256.,0.).r-.5)*.035;}
 float gr=(textureLod(caso,(mat2(.8,.6,-.6,.8)*x/G+SA)/256.,0.).g-.5)*GK,bu=E*buio(x);
 for(int i=0;i<2;i++)if(cella(i,x,v,a,b)){vec2 d=dato(v,a+1.,b-1.);float al=clamp(.5+(d.g-.60)*(i==0?BM.x:BM.y),0.,1.);if(al>0.){al*=finisce((v.y-a.y)/(b.y-a.y),x);float g=d.r*bu;g=clamp(g+gr*(1.-abs(g-.5)),0.,1.);c=mix(c,vec4(rampa(g),1.),al);}}
 return c;}
vec4 vero(vec2 x){vec2 v,a,b;if(SO>.5){vec4 p=P[0];cella(0,vec2(clamp(x.x,p.x,p.x+p.z),clamp(x.y,p.y,p.y+p.w)),v,a,b);return vec4(min(nitida(v,a+2.5,b-2.5)*LV.x,1.),1.);}
 float q=1.-abs(x.x*K/R.x*2.-1.),bu=buio(x);vec3 c=mix(vec3(.239,.020,.031),vec3(.369,.039,.051),q*q*(3.-2.*q));
 for(int i=0;i<2;i++)if(cella(i,x,v,a,b)){float m=dato(v,a+1.,b-1.).g,al=smoothstep(.30,.74,m)*finisce((v.y-a.y)/(b.y-a.y),x);if(al>0.)c=mix(c,min(nitida(v,a+2.5,b-2.5)*(i==0?LV.x:LV.y),1.)*bu,al);}return vec4(c,1.);}
vec2 foglio(vec2 x,vec4 f,vec2 c){x-=c+f.xy;return vec2(x.x*f.z+x.y*f.w,-x.x*f.w+x.y*f.z)+c;}
void main(){vec2 x=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/K,W=R/K;float ap=S.y;
 if(ap<.5){o=stampa(x);return;}
 vec2 xa=foglio(x,FA,vec2(W.x*.5,0.)),xb=foglio(x,FB,vec2(W.x*.5,W.y));float r=clamp(ap*.17,12.,46.),coda=S.w-x.x,q=smoothstep(0.,70.,ap)*N.z,oltre=coda<0.?1e4:0.,go=(x.x-GO.x)/GO.z,la=ap*.5+GO.y*exp(-go*go);
 float ya=S.x+S.z*(xa.x-W.x*.5)-la+bordo(xa.x,N.x)*q,yb=S.x+S.z*(xb.x-W.x*.5)+la+bordo(xb.x,N.x+7.3)*q,eA=ya-xa.y+oltre,eB=xb.y-yb+oltre,fA=fibra(xa.x,N.x)*q*.85,fB=fibra(xb.x,N.x+7.3)*q*1.2;
 float A=clamp((eA+(seme(xa*.9)+seme(xa*.37)-1.)*2.6*q)*K+.5,0.,1.),B=clamp((eB+(seme(xb*.9)+seme(xb*.37)-1.)*2.6*q)*K+.5,0.,1.),carta=max(A,B);vec4 c=vec4(0.);
 if(carta<1.){float om=.66*exp(-max(-eA,0.)/(10.+N.y*9.))+.34*exp(-max(-eB,0.)/6.);om=min(om,.85);vec4 s=vero(x);c=mix(vec4(0.,0.,0.,om),vec4(s.rgb*(1.-om),1.),VE);}
 if(carta>0.){bool su=oltre>0.?x.y<S.x:A>=B;vec2 y=su?xa:xb;float e=su?eA-fA:eB-fB,pr=clamp((e+(seme(y*.71)-.5)*1.3*q)*K+.5,0.,1.),l=exp(-max(e,0.)/24.)*q*(.45+.55*N.y)*smoothstep(0.,190.,coda);vec4 k=vec4(0.);
  if(pr>0.){k=stampa(y+vec2(0.,su?-3.:3.)*l);k.rgb*=su?1.+.20*l:1.-.26*l;}
  if(pr<1.){float f=(seme(vec2(y.x*.9,y.y*.33))-.5)*.07+(seme(y*.31)-.5)*.11+(seme(y*.93)-.5)*.07;vec3 w=vec3(.965,.945,.925)*(1.+f)*mix(.70,1.,smoothstep(0.,3.6,-e))*(su?.95:1.);k=mix(vec4(min(w,1.),1.),k,pr);}
  c=mix(c,k,carta);}
 if(coda>-200.){float m=S.x+S.z*(x.x-W.x*.5),v=(x.y-m)/ap;r*=1.+.16*v+.07*onda(x.y/31.,90.);float u=-(coda+v*r*1.5)/r,t=m-la-5.+bordo(x.x*1.9+S.w,N.x+3.)*q*.7,b=m+la+6.+bordo(x.x*1.9+S.w,N.x+11.)*q*.7,d=max(t-x.y,x.y-b);     // il rotolo di carta che si stacca
  float vi=1.-smoothstep(-2.,14.,d),om=(u>0.?.55*exp(-max(u-1.,0.)*r/28.):.5*exp(-max(-u-1.,0.)*r/15.))*vi;if(abs(u)>1.||d>0.)c.rgb*=1.-om;
  float al=clamp((1.-abs(u))*r*K+.5,0.,1.)*clamp(.5-d*K,0.,1.);if(al>0.){u=clamp(u,-1.,1.);float nz=sqrt(max(1.-u*u,0.)),gi=(S.w+r*asin(u)*1.)*.8,f=(seme(vec2(gi*.35-S.w*.6,x.y*.7))-.5)*.10+(seme(vec2(gi*.1,x.y*.12))-.5)*.12,lu=.40+.66*clamp(-.52*u+.85*nz,0.,1.);lu*=1.-.22*smoothstep(.05,0.,abs(u-.62))-.16*smoothstep(.04,0.,abs(u-.82));c=mix(c,vec4(min(vec3(.955,.925,.900)*(1.+f)*lu,1.),1.),al);}}
 o=c+vec4(vec3((textureLod(caso,(floor(x*K)+.5)/256.,0.).r-.5)/255.)*c.a,0.);}`;

/* dati «velo»: la maschera del filmato non è una sagoma, è l'ombra da dare alla stampa (il tubo): colori interi nel filmato, stampa scura dove stanno le parole */
const SFOCA_VELO = SFOCA.replace('dot(c,vec3(.299,.587,.114))', 'dot(c,vec3(.299,.587,.114))*textureLod(t,p+vec2(0.,.5),0.).g'), TONO_VELO = TONO.replace('return dot(textureLod(film,p,0.).rgb,vec3(.299,.587,.114));', 'return dot(textureLod(film,p,0.).rgb,vec3(.299,.587,.114))*textureLod(film,p+vec2(0.,.5),0.).g;').replace('o=vec4(g,k,0.,1.)', 'o=vec4(g,1.,0.,1.)');

/* «togli il filtro con la mano» (solo per chi passa opz.stracci, vedi creaStracci in mano.js): la stampa è carta incollata sulla scena vera. Dove è strappata si vede la scena; il bordo ha la fibra bianca, più larga in basso; i lembi si arricciano e fanno ombra.
   È un programma a parte: l'apertura e la chiusura usano quello di sempre */
const STRACCI = STAMPA.slice(0, STAMPA.indexOf('void main()')).replace('uniform sampler2D film', 'uniform vec4 BU,MO,RA[5],RB[5];uniform float SM;uniform sampler2D buco;uniform sampler2D film') + `vec3 scena(vec2 x){vec4 p=P[0],f=F[0];return min(nitida((f.xy+(x-p.xy)/p.zw*f.zw)*D,vec2(2.5),D-2.5)*LV.x,1.);}
float q2(vec2 p,float s){return textureLod(caso,(p/s+.5)/256.,0.).r*2.-1.;}
vec4 buca(vec2 x){return textureLod(buco,x/(BU.z*BU.xy),0.);}
float rum(vec2 p){p+=SM*37.;return MO.x*(.95*q2(p,46.)+.52*q2(p.yx+311.,17.)+.25*q2(p+97.,5.9)+.13*q2(p+41.,2.3));}
vec4 su(vec4 a,vec4 b){return b+a*(1.-b.a);}
float vita(float a){return a<=0.?0.:1.-exp(-6.5*a)*cos(10.5*a);}
void main(){vec2 x=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/K;vec4 f=buca(x),c;float d=f.r,libero=smoothstep(3.,20.,f.b);
 if(d<-80.)c=stampa(x);
 else{vec2 e=vec2(BU.z,0.),n=vec2(buca(x+e).r-buca(x-e).r,buca(x+e.yx).r-buca(x-e.yx).r);n/=length(n)+.02;                    // n guarda verso il buco
  float D=d+rum(x)+30.*(1.-smoothstep(.02,.15,f.a)),A=clamp(D*K+.5,0.,1.),E=-D,giu=.5-.5*n.y,qua=smoothstep(-79.,-46.,d);c=vec4(0.);
  if(A>0.){vec3 s=scena(x)+(seme(x*.83)-.5)*.05;vec2 y=x-vec2(9.,14.);float om=.62*smoothstep(.03,.66,buca(y).a+.05*q2(y+SM*37.,46.))+.34*exp(-max(D,0.)/5.)*smoothstep(.02,.2,f.a);c=vec4(s*(1.-min(om,.82)),1.);}
  if(A<1.){vec2 p=x+n*max(E,0.);vec4 g=buca(p);float eta=MO.w-g.g,vv=vita(eta),q=.5+.5*q2(p+SM*11.,38.),fi=(1.3+8.5*q*q*(.35+giu*1.1)+2.2*abs(q2(p,7.))+1.1*abs(q2(x,2.4)))*MO.z;
   float l0=.5+.5*q2(p.yx+SM*23.,83.),li=smoothstep(.42,.95,l0+.14*giu)*(.22+.90*giu+.34*abs(n.x))+.55*smoothstep(.70,.98,l0)*giu,w=MO.y*li*vv*libero;w*=1.+.07*q2(x,11.)+.04*q2(x,3.1);
   vec4 k=stampa(x);float lx=dot(n,vec2(.5,.86)),b=exp(-max(E,0.)/15.)*libero*qua;                                                       // vicino allo strappo la carta è rialzata: prende luce da una parte e ombra dall'altra
   k=lx<0.?su(k,vec4(vec3(1.),1.)*(-lx*.13*b)):su(k,vec4(0.,0.,0.,lx*.30*b));
   float pr=clamp((E-fi+(seme(x*.71)-.5)*1.3)*K+.5,0.,1.);
   if(pr<1.){float r=(seme(vec2(x.x*.9,x.y*.33))-.5)*.07+(seme(x*.31)-.5)*.11+(seme(x*.93)-.5)*.07;vec3 o=vec3(.965,.945,.925)*(1.+r)*mix(.74,1.,smoothstep(0.,3.4,E));k=mix(vec4(min(o,1.),1.),k,pr);}
   if(w>2.){float u=E/w,om=.55*exp(-max(E-w,0.)/(3.+w*.30))*(.35+.65*giu)*smoothstep(2.,12.,w)*step(1.,u);k=su(k,vec4(0.,0.,0.,om*libero*qua));
    float al=clamp((w-E)*K+.5,0.,1.)*smoothstep(2.,5.,w);if(al>0.){float t=1.-smoothstep(0.,.46,u),z=.42*smoothstep(.45,1.,u);vec2 N2=n*(t*.96-z);float lu=clamp(dot(vec3(N2,sqrt(max(1.-dot(N2,N2),0.))),vec3(-.45,-.60,.66)),0.,1.),r=(seme(x*vec2(.35,.7))-.5)*.10+(seme(x*.12)-.5)*.10;
     vec3 o=vec3(.965,.938,.915)*(1.+r)*(.50+.60*lu);o=mix(o,vec3(.99,.975,.955),.7*(1.-smoothstep(1.,3.5,w-E)));o*=1.-.13*smoothstep(.10,0.,abs(u-.44+.06*q2(x,21.)));k=mix(k,vec4(min(o,1.),1.),al);}}
   c=mix(k,c,A);}
 }
 for(int i=0;i<5;i++){vec4 a=RA[i],b=RB[i];if(b.y<1.)continue;vec2 v=x-a.xy,q=vec2(a.w,-a.z);float s=dot(v,a.zw),t=dot(v,q)/b.x,r=b.y*(1.+.14*t+.10*onda(dot(v,q)/23.,90.+b.w)),u=(s-r*.7)/r;                        // il rotolo di carta davanti alla punta
  float bd=abs(t)-1.-.10*onda(s/7.+b.z*.2,b.w+(t>0.?3.:11.)),vi=(1.-smoothstep(-.05,.35,bd))*libero;if(vi<=0.||abs(u)>4.)continue;
  vec2 lo=vec2(.55,.83);float ver=dot(a.zw,lo),om=(u>0.?(.30+.30*max(ver,0.)):(.30+.30*max(-ver,0.)))*exp(-max(abs(u)-1.,0.)*r/(r*.9+4.))*vi;c=su(c,vec4(0.,0.,0.,om));
  float al=clamp((1.-abs(u))*r*K+.5,0.,1.)*clamp(.5-bd*b.x*K,0.,1.)*step(.02,libero)*libero;if(al>0.){u=clamp(u,-1.,1.);float z=sqrt(max(1.-u*u,0.)),gi=(b.z+r*asin(u))*.8,fr=(seme(vec2(gi*.35-b.z*.6,dot(v,q)*.7))-.5)*.10+(seme(vec2(gi*.1,dot(v,q)*.12))-.5)*.12,lu=.44+.62*clamp(dot(vec3(a.zw*u,z),vec3(-.45,-.60,.70)),0.,1.);lu*=1.-.22*smoothstep(.06,0.,abs(u-.62))-.16*smoothstep(.05,0.,abs(u-.84));c=mix(c,vec4(min(vec3(.955,.925,.900)*(1.+fr)*lu,1.),1.),al);}}
 o=c+vec4(vec3((textureLod(caso,(floor(x*K)+.5)/256.,0.).r-.5)/255.)*c.a,0.);}`;

const COLORI = { rosso: [[.690, .149, .118], [.455, .075, .060], [.918, .300, .200]], carta: [[.937, .910, .886], [.862, .815, .782], [.878, .267, .173]], nero: [[.055, .043, .039], [.150, .038, .030], [.690, .149, .118]] };
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dati = new Map();
const leggi = (u) => { if (!dati.has(u)) dati.set(u, fetch(u).then((r) => r.json())); return dati.get(u); };

/** una tabella di numeri a caso fissa: grana (gaussiana) e strappi (uniforme) sono uguali su ogni telefono */
function caso() { const n = 256 * 256, t = new Uint8Array(n * 4); let s = 1234567; const r = () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; for (let i = 0; i < n; i++) { t[i * 4] = r() * 256; t[i * 4 + 1] = lim(127.5 + 38 * Math.sqrt(-2 * Math.log(1 - r() * .99999)) * Math.cos(6.2831853 * r()), 0, 255); t[i * 4 + 3] = 255; } return t; }

export function creaStampa(tela, opz) {
  const { fondo = 'rosso', posa, sotto = 'ledwall', suTempo, ogni, caduta, denso = 2, stracci = null } = opz, stop = new AbortController(), { signal } = stop;
  const striscia = { y: 0, apertura: 0, pendenza: 0, avanza: 1, alza: 0, x: 0, gonfia: 0, ...opz.striscia }, fogli = { alto: [0, 0, 0], basso: [0, 0, 0], sotto: 1 };       // fogli: quanto si sono spostati i due pezzi del manifesto (x, y in punti, giro in radianti); sotto 0 = si vede quello che c'è dietro la tela
  let base = opz.base || '', C = null, gl = null, pr = null, tx = null, W = 0, H = 0, K = 1, id = 0, acceso = false, visibile = true, morto = false, fermo = opz.fermo ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  let deriva = 0, prestato = false, video = null, pieno = false, nuovo = false, fw = 0, fh = 0, tel = false, fase = 'ferma', tFase = 0, luce = 1, salita = true, mano = [-1e4, -1e4], voce = 0, ultimo = 0, firma = '', disegnati = 0, medio = 0, lenti = 0, T0 = performance.now(), risolvi, celle = [];
  const pronta = new Promise((si) => { risolvi = si; });

  /* ── grafica ── */
  function programma(fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return p; }
  function legge(p) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('stampa: ' + (gl.getAttachedShaders(p).map((x) => gl.getShaderInfoLog(x)).join('\n') || gl.getProgramInfoLog(p))); const u = { p }; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const q = gl.getActiveUniform(p, i).name; u[q.replace('[0]', '')] = gl.getUniformLocation(p, q); } return u; }
  function piano(filtro = gl.LINEAR, giro = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, giro], [gl.TEXTURE_WRAP_T, giro]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
  function quadro() { const t = piano(), f = gl.createFramebuffer(); return { t, f, w: 0, h: 0 }; }
  function misuraQ(q, w, h) { if (q.w === w && q.h === h) return; q.w = w; q.h = h; gl.bindTexture(gl.TEXTURE_2D, q.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0); }
  const usa = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  async function monta() {
    gl = tela.getContext('webgl2', { antialias: false, alpha: !fondo || !!opz.alfa, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return cade('senza WebGL2');
    const par = gl.getExtension('KHR_parallel_shader_compile'), p = [C.velo ? SFOCA_VELO : SFOCA, C.velo ? TONO_VELO : TONO, FONDO, stracci ? STRACCI : STAMPA].map(programma); if (par) while (!signal.aborted && !gl.isContextLost() && p.some((x) => !gl.getProgramParameter(x, par.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 12));
    if (signal.aborted) return; try { const [a, b, c, d] = p.map(legge); pr = { a, b, c, d }; } catch (e) { return cade(e); }
    gl.useProgram(pr.a.p); gl.uniform1i(pr.a.t, 0); gl.useProgram(pr.b.p); gl.uniform1i(pr.b.film, 0); gl.uniform1i(pr.b.sf, 1); gl.useProgram(pr.d.p); ['film', 'tono', 'fondo', 'caso', ...(stracci ? ['buco'] : [])].forEach((n, i) => gl.uniform1i(pr.d[n], i));
    gl.bindVertexArray(gl.createVertexArray()); gl.disable(gl.BLEND); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    tx = { film: piano(), sa: quadro(), sb: quadro(), tono: quadro(), fondo: quadro(), caso: piano(gl.LINEAR, gl.REPEAT) }; gl.bindTexture(gl.TEXTURE_2D, tx.caso); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, caso()); if (stracci) tx.buco = piano(); return true;
  }
  function cade(perche) { if (morto) return; morto = true; cancelAnimationFrame(id); id = 0; video?.pause(); tela.style.visibility = 'hidden'; console.warn('stampa', perche); caduta?.(String(perche)); risolvi(false); }
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cade('contesto perso'); }, { signal });

  /* ── misure ── */
  function misura() {
    const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h || !C) return false; if (w === W && h === H && celle.length) return true; W = w; H = h; posiziona(); return true;
  }
  const copre = (q) => { const r = C.ritaglio_tel, c = q.find(Boolean); if (!r || !c) return true; const k = C.soggetti[q.indexOf(c)], w = c.h * (k.w * C.w) / (k.h * C.h); return c.x + (r[0] - k.x) / k.w * w <= .5 && c.x + (r[0] + r[1] - k.x) / k.w * w >= W - .5; };
  const scala = () => Math.min(devicePixelRatio || 1, denso) * (1 - .22 * lenti);
  function posiziona() {
    const q = posa(W, H); if (tel && !copre(q)) { tel = false; if (video) { const t = video.currentTime; pieno = false; video.src = file(); video.load(); video.currentTime = t; if (acceso && visibile && fase !== 'pausa') parte(); } } const r = (tel && C.ritaglio_tel) || [0, 1]; celle = C.soggetti.map((s, i) => { const c = q[i]; if (!c) return null; const k = (s.w * C.w) / (s.h * C.h); return { x: c.x, y: c.y, w: c.h * k, h: c.h, f: [(s.x - r[0]) / r[1], s.y, s.w / r[1], s.h] }; }); firma = ''; nuovo = pieno; stracci?.misura(W, H);
  }

  /* ── filmato ── */
  const file = () => base + (tel ? C.tel : C.file);
  function carica(sorgente, w, h) { usa(0, tx.film); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorgente); fw = w; fh = h / 2; pieno = true; nuovo = true; }
  /** i toni si ricalcolano solo quando cambia il fotogramma */
  function prepara() {
    nuovo = false; const c = celle.find(Boolean); if (!c) return; const piu = W <= 760 ? .6 : lim(H / 900, .8, 1.25), rag = (opz.raggio || 4.5) * piu * fh * c.f[3] / c.h, w = Math.round(fw / 2), h = Math.round(fh / 2), l = opz.luce || C.luce || [1.4]; misuraQ(tx.sa, w, h); misuraQ(tx.sb, w, h); misuraQ(tx.tono, fw, Math.round(fh));
    gl.useProgram(pr.a.p); usa(0, tx.film); gl.bindFramebuffer(gl.FRAMEBUFFER, tx.sa.f); gl.viewport(0, 0, w, h); gl.uniform2f(pr.a.R, w, h); gl.uniform1f(pr.a.Y, .5); gl.uniform1f(pr.a.M, .5 - 1 / fh); gl.uniform2f(pr.a.d, rag / fw, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    usa(0, tx.sa.t); gl.bindFramebuffer(gl.FRAMEBUFFER, tx.sb.f); gl.uniform1f(pr.a.Y, 1); gl.uniform1f(pr.a.M, 1); gl.uniform2f(pr.a.d, 0, rag / fh); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(pr.b.p); usa(0, tx.film); usa(1, tx.sb.t); gl.bindFramebuffer(gl.FRAMEBUFFER, tx.tono.f); gl.viewport(0, 0, tx.tono.w, tx.tono.h); gl.uniform2f(pr.b.R, tx.tono.w, tx.tono.h); gl.uniform2f(pr.b.L, l[0], l[1] ?? l[0]); const cu = curve(); gl.uniform2f(pr.b.U, cu[0], cu[1] ?? cu[0]); gl.uniform1f(pr.b.X, C.soggetti[1]?.x ?? 2); gl.uniform1f(pr.b.F, opz.contrasto || 1.3); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function creaVideo() {
    video = document.createElement('video'); video.muted = true; video.defaultMuted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.preload = 'auto'; video.loop = !!C.anello; video.disableRemotePlayback = true; video.crossOrigin = 'anonymous'; let visto = -1;
    let caldo = false;
    /* il primo caricamento di un filmato costa: si fa a vuoto mentre il manifesto aspetta fermo, così non cade a strappo cominciato. La stampa resta quella del primo fotogramma */
    const scalda = () => { if (caldo) return; caldo = true; const t = piano(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); gl.deleteTexture(t); };
    const prendi = () => { if (morto || signal.aborted || !gl || video.readyState < 2 || !video.videoWidth) return; if (pieno && !acceso) return scalda(); carica(video, video.videoWidth, video.videoHeight); visto = video.currentTime; risolvi(true); };
    if (video.requestVideoFrameCallback) { const f = () => { if (signal.aborted) return; prendi(); video.requestVideoFrameCallback(f); }; video.requestVideoFrameCallback(f); } video.guarda = () => { if (!video.requestVideoFrameCallback && video.currentTime !== visto) prendi(); };
    video.addEventListener('seeked', prendi, { signal }); video.addEventListener('loadeddata', prendi, { signal }); video.addEventListener('ended', () => { if (fase !== 'gira' && fase !== 'sale') return; if (C.giro != null) { video.currentTime = C.giro; parte(); } else passa(C.resta ? 'resta' : 'tiene'); }, { signal }); video.addEventListener('error', () => { console.warn('stampa: filmato non leggibile, resta il primo fotogramma'); }, { signal });
    video.src = file(); video.load();
  }
  const curve = () => [].concat(opz.curva || C?.curva || .62);
  const passa = (f) => { fase = f; tFase = performance.now(); };
  /* la rete e la scheda video sono di chi si vede. Se il manifesto si spegne col filmato a metà lo scarico si ferma, e riprende quando torna; con la sala aperta sopra («ap-stato») gli altri manifesti riposano */
  let riposa = 0, coperta = false; const vivo = () => (acceso && visibile && !coperta) || prestato, intero = () => { const b = video.buffered; return b.length > 0 && b.end(b.length - 1) >= (video.duration || 1e9) - .15; };
  const molla = () => { clearTimeout(riposa); riposa = setTimeout(() => { if (!video || video.vuoto || morto || vivo() || intero()) return; video.vuoto = true; video.removeAttribute('src'); video.load(); }, 500); }, riprendi = () => { clearTimeout(riposa); if (video?.vuoto) { video.vuoto = false; video.src = file(); video.load(); } };
  document.addEventListener('ap-stato', (e) => { const c = /^(alto|seduto)$/.test(e.detail?.stato) && !e.target.contains(tela) && !tela.closest('.ap-sala'); if (c === coperta) return; coperta = c; cambia(); if (c) molla(); }, { signal });
  const parte = () => { if (!video || fermo) return; riprendi(); if (video.ended || (video.duration && video.currentTime >= video.duration - .02)) { if (C.resta) return passa('resta'); if (C.giro != null) video.currentTime = C.giro; } const p = video.play(); p?.catch?.(() => { const via = () => { if ((acceso || prestato) && fase !== 'pausa') video.play().catch(() => {}); }; for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, via, { once: true, passive: true, signal }); }); };
  /** l'esposizione: sale da nero quando il manifesto si scopre, scende a zero quando il gesto è finito (restano le sagome), poi si ricomincia */
  function esposizione(t) {
    const s = (t - tFase) / 1000; if (fase === 'sale') { luce = lim(s / .5); if (s >= .5) passa('gira'); } else if (fase === 'gira' || fase === 'pausa' || fase === 'resta') luce = 1; else if (fase === 'tiene') { luce = 1; if (s >= (C.tieni ?? 0)) passa('scende'); } else if (fase === 'scende') { luce = 1 - lim(s / .35); if (s >= .35) { passa('torna'); video.currentTime = 0; parte(); } } else if (fase === 'torna') { luce = 0; if (s > .06 && !video.seeking) passa('sale'); }
    return luce * luce * (3 - 2 * luce);
  }

  /* il respiro di chi e' rimasto fermo sull'ultimo fotogramma: una camera a mano che si avvicina di un soffio e torna. Parte e finisce da zero, si ferma con lo strappo */
  const respira = () => { const a = C.resta || 0, q = (1 - Math.cos(deriva * 1.25)) / 2, m = Math.min(1, deriva / 2); return [1 + a * q, a * H * .22 * Math.sin(deriva * .8) * m, a * H * .12 * Math.sin(deriva * 1.1) * m]; };

  /* ── disegno ── */
  function disegna(t = performance.now()) {
    if (morto || !pr || !pieno || !misura()) return false; const k = scala(), w = Math.round(W * k), h = Math.round(H * k); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } K = w / W; if (nuovo) prepara();
    const T = (t - T0) / 1000 % 3600 + 4, e = fase === 'ferma' ? 1 : esposizione(t), piu = W <= 760 ? .6 : lim(H / 900, .8, 1.25), tic = Math.floor(t / 100);
    if (fondo) { const [c, s, o] = COLORI[fondo] || COLORI.rosso, fk = .75, a = Math.max(2, Math.round(W * fk)), b = Math.max(2, Math.round(H * fk)); misuraQ(tx.fondo, a, b); gl.useProgram(pr.c.p); gl.bindFramebuffer(gl.FRAMEBUFFER, tx.fondo.f); gl.viewport(0, 0, a, b); gl.uniform2f(pr.c.R, a, b); gl.uniform1f(pr.c.T, T); gl.uniform1f(pr.c.V, voce); gl.uniform3fv(pr.c.C, c); gl.uniform3fv(pr.c.SCU, s); gl.uniform3fv(pr.c.HOT, o); gl.uniform2f(pr.c.M, mano[0] / H, mano[1] / H); const v = (opz.voce ? opz.voce(W, H) : celle.map((c) => c && [c.x + c.w * .5, c.y + c.h * .28])).filter(Boolean); gl.uniform2f(pr.c.B0, v[0][0] / H, v[0][1] / H); gl.uniform2f(pr.c.B1, v[1] ? v[1][0] / H : -10, v[1] ? v[1][1] / H : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const u = pr.d; gl.useProgram(u.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); usa(0, tx.film); usa(1, tx.tono.t); usa(2, fondo ? tx.fondo.t : tx.caso); usa(3, tx.caso);
    gl.uniform2f(u.R, w, h); gl.uniform2f(u.D, fw, Math.round(fh)); gl.uniform1f(u.K, K); gl.uniform1f(u.E, Math.pow(Math.max(e, 0), curve()[0])); gl.uniform1f(u.G, 1.5 * piu); gl.uniform1f(u.GK, (opz.grana || .067) / .149); gl.uniform1f(u.FO, fondo ? 1 : 0); gl.uniform1f(u.SO, sotto === 'scena' ? 1 : 0); gl.uniform1f(u.VE, fogli.sotto); const lv = [].concat(opz.colore || 1.12); gl.uniform3f(u.LV, lv[0], lv[1] ?? lv[0], 1);
    gl.uniform2f(u.SA, (tic * 97) % 256, (tic * 57) % 256); const P = new Float32Array(8), F = new Float32Array(8), B = [1, 1], rs = fase === 'resta' || deriva ? respira() : null; celle.forEach((c, i) => { if (!c) return; P.set(rs ? [c.x + c.w * (.5 - .5 * rs[0]) + rs[1], c.y + c.h * (1 - rs[0]) + rs[2], c.w * rs[0], c.h * rs[0]] : [c.x, c.y, c.w, c.h], i * 4); F.set(c.f, i * 4); B[i] = lim(2.2 * c.h * K / (fh * c.f[3]) / .30, 2, 24); }); gl.uniform4fv(u.P, P); gl.uniform4fv(u.F, F); gl.uniform2f(u.BM, B[0], B[1]);
    const s = striscia, m = lim(W / 900, .62, 1.15), giu = (f) => [f[0], f[1], Math.cos(f[2]), Math.sin(f[2])]; gl.uniform4f(u.S, s.y, s.avanza <= 0 ? 0 : s.apertura, s.pendenza, s.avanza >= 1 ? 1e5 : -80 + (W + 160) * s.avanza); gl.uniform3f(u.N, 13 + s.y / 170, s.alza, m); gl.uniform3f(u.GO, s.x, s.gonfia, Math.max(90, W * .13)); const bu = opz.buio?.(W, H) || [1e6, 1e6 + 1, 1]; const pd = [].concat((typeof opz.piede === 'function' ? opz.piede(W, H) : opz.piede) ?? 2); gl.uniform4f(u.Q, pd[0], bu[0], bu[1], bu[2]); gl.uniform1f(u.QF, pd[1] ?? 1); gl.uniform4fv(u.FA, giu(fogli.alto)); gl.uniform4fv(u.FB, giu(fogli.basso)); if (stracci) strappato(u); gl.drawArrays(gl.TRIANGLES, 0, 3); disegnati++; if (video && suTempo) suTempo(video.currentTime, video.duration || C.n / C.fps); return true;
  }
  /* la pianta degli strappi va nella scheda video solo quando è cambiata */
  let vPianta = -1, mPianta = ''; function strappato(u) {
    const [w, h, q] = stracci.pianta, D = stracci.dati; usa(4, tx.buco); if (D && (vPianta !== stracci.versione || mPianta !== w + 'x' + h)) { if (mPianta !== w + 'x' + h) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, D); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, D); vPianta = stracci.versione; mPianta = w + 'x' + h; }
    const R = stracci.rotoli; gl.uniform4f(u.BU, w, h, q, 0); gl.uniform4f(u.MO, stracci.bordo, stracci.lembo, stracci.fibra, stracci.tempo); gl.uniform1f(u.SM, stracci.seme); for (const [n, o] of [['RA', 0], ['RB', 4]]) if (u[n]) { const v = new Float32Array(20); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) v[i * 4 + j] = R[i * 8 + o + j]; gl.uniform4fv(u[n], v); }
  }
  function giro(t) {
    id = 0; if (!acceso || !visibile || coperta || morto) return; id = requestAnimationFrame(giro); const dt = Math.min(64, t - ultimo); ultimo = t; if (fase === 'resta') deriva += dt / 1000; ogni?.(t, dt, api); stracci?.passo(dt / 1000); video?.guarda();
    // si ridisegna solo se è cambiato qualcosa: un fotogramma del filmato, la striscia, la luce, o la grana che bolle (10 volte al secondo)
    const s = striscia, f = [s.y.toFixed(2), s.apertura.toFixed(2), s.pendenza.toFixed(4), s.avanza.toFixed(4), s.x.toFixed(1), s.gonfia.toFixed(1), s.alza.toFixed(2), Math.floor(t / 100), luce, fase, fase === 'resta' ? Math.floor(deriva * 30) : '', fogli.alto, fogli.basso, fogli.sotto, voce.toFixed(2), stracci ? stracci.versione : ''].join(); if (f === firma && !nuovo) return; firma = f; if (disegna(t) && dt < 60) { medio += (dt - medio) * .05; if (disegnati > 90 && medio > 23 && lenti < 2) { lenti++; medio = 14; disegnati = 0; } }
  }
  const sveglia = () => { if (!id && acceso && visibile && !coperta && !morto && pr) { ultimo = performance.now(); id = requestAnimationFrame(giro); } };

  /* ── comandi ── */
  /* la prima immagine si decodifica fuori dal filo principale: da <img> costava 20-30 ms a strappo già cominciato */
  const immagine = async (f) => { try { return await createImageBitmap(await (await fetch(f)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = f; await i.decode(); return i; } };
  let avvio = null; const primo = () => opz.primo && (typeof opz.primo === 'string' ? opz.primo : tel ? opz.primo.tel : opz.primo.pc);
  const prepara1 = () => avvio ||= (async () => {
    C = typeof opz.clip === 'string' ? (await leggi(base + 'clip.json'))[opz.clip] : opz.clip; if (signal.aborted) return; W = tela.clientWidth; H = tela.clientHeight; const q = posa(W, H).find(Boolean), alta = q ? q.h * Math.min(devicePixelRatio || 1, 2) : 1e4, rete = navigator.connection; tel = opz.tel ?? (alta < 900 || !!rete?.saveData || /2g|3g/.test(rete?.effectiveType || '')); if (!C.tel || !copre(posa(W, H))) tel = false;
    posiziona(); const ok = await monta(); if (!ok || signal.aborted) return;
    const f = primo(); if (f) immagine(f).then((i) => { if (!(signal.aborted || pieno || morto)) { carica(i, i.naturalWidth || i.width, i.naturalHeight || i.height); risolvi(true); firma = ''; sveglia(); if (!acceso) disegna(); } i.close?.(); }).catch(() => {});
    if (!fermo) creaVideo(); else if (!f) { creaVideo(); video.addEventListener('loadeddata', () => { video.currentTime = opz.fotogramma || 0; }, { signal, once: true }); }
    sveglia();
  })();
  const vista = new IntersectionObserver(([e]) => { visibile = e.isIntersecting && !document.hidden; cambia(); }, { rootMargin: '2% 0px' }); vista.observe(tela); document.addEventListener('visibilitychange', () => { const r = tela.getBoundingClientRect(); visibile = !document.hidden && r.bottom > 0 && r.top < innerHeight; cambia(); }, { signal });
  function cambia() { if (!video) return sveglia(); if (prestato && !acceso) { if (document.hidden) video.pause(); else parte(); return; } if (acceso && visibile && !coperta) { if (fase !== 'pausa' && fase !== 'tiene' && fase !== 'scende' && fase !== 'resta') parte(); sveglia(); } else { video.pause(); molla(); } }
  const api = {
    striscia, fogli, pronta, tela,
    /** si accende: la luce sale da zero in mezzo secondo (salita: false per partire già in piena luce) */
    async accendi({ salita: s = true } = {}) { if (morto) return; if (acceso && fase !== 'pausa') return; const da = fase; acceso = true; if (da === 'pausa') passa('gira'); else { passa(s && !fermo ? 'sale' : 'gira'); if (s && !fermo) luce = 0; } await prepara1(); if (!acceso || morto) return; if (fase === 'pausa' && da !== 'pausa') { cambia(); return sveglia(); }          // messa in pausa mentre caricava: resta ferma
      if (da !== 'pausa') { deriva = 0; if (video && video.currentTime > .05 && !C.anello) video.currentTime = 0; } if (da !== 'pausa' && s && !fermo) passa('sale'); cambia(); sveglia(); },
    spegni() { acceso = false; if (!prestato) { video?.pause(); molla(); } cancelAnimationFrame(id); id = 0; },
    /** il filmato serve anche a qualcun altro: finché è prestato continua a girare anche con la stampa spenta */
    presta(si) { prestato = si; if (!acceso) cambia(); },
    pausa() { passa('pausa'); video?.pause(); },
    /** torna alla prima posa mentre nessuno guarda: chi rientra nel manifesto vede il gesto dall'inizio, senza salti */
    riavvolgi() { if (acceso || morto || !pr || !C || C.anello) return; passa('ferma'); deriva = 0; if (video && !video.vuoto) video.currentTime = 0; const f = primo(); if (f) immagine(f).then((i) => { if (!acceso && !morto) { carica(i, i.naturalWidth || i.width, i.naturalHeight || i.height); firma = ''; disegna(); } i.close?.(); }).catch(() => {}); },
    vai(s) { if (video) { video.currentTime = s; if (fase === 'tiene' || fase === 'scende' || fase === 'torna' || fase === 'resta') { deriva = 0; passa('gira'); } } },
    carica: prepara1, disegna, misura() { W = 0; misura(); }, mano(x, y) { mano = [x, y]; }, voce(v) { voce = v; },
    stato: () => ({ morto, acceso, visibile, fase, luce, tempo: video?.currentTime ?? 0, durata: video?.duration || 0, gira: !!video && !video.paused, tel, K: +K.toFixed(2), tela: [tela.width, tela.height], film: [fw, fh * 2], disegnati, medio: +medio.toFixed(1), lenti }),
    get celle() { return celle; }, get dati() { return C; }, get video() { return video; },
    distruggi() { stop.abort(); acceso = prestato = false; morto = true; cancelAnimationFrame(id); vista.disconnect(); if (video) { video.pause(); video.removeAttribute('src'); video.load(); } gl?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  addEventListener('resize', () => { if (acceso) { W = 0; firma = ''; } }, { signal, passive: true });
  return api;
}
