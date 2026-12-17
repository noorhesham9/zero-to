varying vec3 P,N,L; varying vec2 U;
uniform mat4 lightVP;
uniform sampler2D shadowTex,mirrorMap;
uniform float mirrored,outside;
uniform mat4 mirrorVP;
float skylight(vec3 point){
 vec3 coord=(lightVP*vec4(point,1.)).xyz*.5+.5;
 if(max(abs(coord.x-.5),abs(coord.y-.5))>.495)return 1.;
 float sum=0.;
 for(int i=0;i<14;i++){
   float a=float(i)*2.399963;
   vec2 off=vec2(cos(a),sin(a))*sqrt(float(i))*.00064;
   float s=textureLod(shadowTex,coord.xy+off,0.).x;
   sum+=smoothstep(-.0006,.0006,s-coord.z+.0013);
 }
 return sum/14.;
}
uniform sampler2D grain,title,tag;
uniform float clock,sun,portrait,role,depth;
uniform vec3 base;
float printInk(sampler2D t,vec2 q){
 return texture2D(t,q).a*step(max(abs(q.x-.5),abs(q.y-.5)),.5);
}
float beam(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)-smoothstep(b-s,b+s,x);}
void main(){
 if(mirrored>.5 && P.y< -3.24) discard;
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec2 q=L.xy+L.z*vec2(.43,.65);
 if(role==2. || role==3.) q=U*vec2(21.,9.);
 vec3 g=texture2D(grain,q*.46).rgb-.5;
 vec3 g2=texture2D(grain,q*.105).rgb-.5;
 float tooth=dot(g,vec3(.118,.074,.215))+dot(g2,vec3(.037,.021,.079));
 // Cross-lit pulp, with longer fibres and ink pickup at two scales.
 float sizing=texture2D(grain,q*vec2(.084,.019)).b-.5;
 float fleck=texture2D(grain,q.yx*vec2(.011,.067)).g-.5;
 vec3 viewDir=normalize(cameraPosition-P);
 vec3 specDir=reflect(-viewDir,n);
 vec3 pulp=texture2D(grain,q*.027).rgb-.5;
 float fibre=dot(g2,vec3(.26,.15,.38))+dot(pulp,vec3(.066,.08,.08));
 float d=P.x-.95*P.y+.42*P.z+1.9*(1.-sun);
 float shade=beam(d,-6.1,-4.65,.22)*.42+beam(d,-3.9,-3.66,.12)*.26+beam(d,2.8,3.55,.16)*.36+smoothstep(4.,7.,d)*.5;
 float key=max(0.,dot(n,normalize(vec3(.47,.87,.93))));
 float direct=clamp(.298+key*1.04+P.y*.018-shade+fibre*.245+sizing*.19+fleck*.034,.19,1.08);
 vec3 col=base;
 float coverage=0.;
 if(role==1.){
  vec2 t=vec2((L.x+.04)/mix(8.4,5.9,portrait)+.5,(L.y-3.16)/1.38);
  coverage=printInk(title,t);
  direct*=.56+.44*smoothstep(-3.38,-2.55,L.y);
 }
 if(role==2.){
  vec2 t=vec2((U.x-mix(.467,.5,portrait))*mix(2.6,5.83,portrait)+.5,(U.y-.247)*3.55);
  coverage=printInk(tag,t);
  direct*=1.-.27*smoothstep(3.7,6.,P.x+.66*P.z);
 }
 if(role==3.)direct*=.82+.23*smoothstep(.0,.12,U.y);
 float occlusion=mix(1.,.36+.55*smoothstep(-2.,4.,P.y-P.x*.32),min(depth,1.));
 if(role==4.){
   direct=.115+.82*max(0.,dot(n,normalize(vec3(-.65,.3,.74))))+.19*smoothstep(-2.,3.,P.y);
   occlusion=exp(-depth*.176);
   direct+=.27*pow(1.-abs(dot(normalize(cameraPosition-P),n)),3.);
 }
 if(role==5.){
   direct=.12+(.16+.96*exp(-abs(L.x+1.4)*.32))*(.72+.32*cos(L.y*.75+depth*.47));
   occlusion=.72+.28*cos(depth*.4);
 }
 if(role==2.||role==3.)direct=max(direct,.51+.44*exp(-.18*abs(P.x+2.))-.22*shade);
 if(role==0.||role==1.||role==2.||role==3.)direct*=.57+.43*skylight(P);
 if(role==4.)direct*=.62+.53*skylight(P);
 if(role==5.)direct*=.53+.67*skylight(P);
 col*=mix(vec3(1.,.84,.79),vec3(1.),clamp(direct,0.,1.))*direct*occlusion;
 if(role==4.){
   col+=vec3(.07,.15,.67)*exp(-depth*.12)*(.38+.62*smoothstep(-2.,2.,P.y))*pow(1.-abs(n.z),2.);
   col+=vec3(.01,.04,.17)*exp(-depth*.085)*smoothstep(1.,3.,abs(P.y));
 }
 if(role==4.||role==5.){
   float line=dot(specDir,normalize(vec3(.27,.84,.33)))+.13*sin(P.y*1.83+depth*.46)+.06*P.x;
   float cool=beam(line,.24,.38,.094)*.13+beam(line,.11,.13,.03)*.26+beam(line,-.56,-.32,.16)*.29;
   float ao=role==4.?exp(-depth*.14):.72;
   float brush=texture2D(grain,L.xy*vec2(.002,.43)).r-.5;
   col+=vec3(.26,.53,1.)*cool*ao*(1.+.18*brush);
   col+=vec3(.94,.58,.29)*pow(1.-clamp(abs(dot(n,viewDir)),0.,1.),4.)*.49*ao;
   if(role==5.) col*=.56+.44*smoothstep(-3.37,-2.,P.y);
   col+=vec3(.08,.13,.42)*ao*exp(-abs(L.y-2.+sin(depth*.49)*2.)*.9);
 }
 if(role==6.){
    float x=P.x-.12;
    float z=abs(P.z);
    float k=exp(-abs(x)*1.19);
    col=vec3(.027,.034,.085)+vec3(.04,.12,.39)*exp(-abs(abs(x)-2.4)*1.5)*(.6+.43*sin(z*3.5+x));
    col+=vec3(1.,.32,.05)*k*(.27+.14*cos(z*.86))*(.64+.38*g.r);
    col+=vec3(1.,.62,.3)*exp(-abs(x)*17.)*.32;
    vec4 projected=mirrorVP*vec4(P,1.);
    vec2 uv=projected.xy/projected.w*.5+.5;
    vec2 rough=texture2D(grain,P.xz*vec2(.011,.047)).rg-.5;
    vec3 reflected=texture2D(mirrorMap,uv+rough*.0042).rgb;
    col=mix(col*.37+reflected*vec3(.52,.56,.69),reflected*vec3(.65,.7,.83),smoothstep(32.,50.,z));
 }
 if(role==5.||role==6.)col*=smoothstep(2.59,2.95,clock);
 col=mix(col,vec3(.046,.042,.058)+tooth*.15,coverage*.986);
 col*=1.+tooth*(role<4.?1.04:.36);
 if(role<4.){
    float dry=pow(max(0.,g.r+g2.g*.57),4.)*coverage;
    col+=vec3(.42,.37,.32)*dry*.53;
    col*=vec3(1.,.98,.96);
    col+=tooth*vec3(.014,.016,.025);
 }
 if(role==7.){
    col=vec3(1.,.86,.72)*(.62+smoothstep(-1.9,.87,L.y)*.37);
    col*=.89+.11*smoothstep(0.,.07,.145-abs(L.x));
 }
 float vignette=clamp(1.12-.22*pow(length(normalize(cameraPosition-P).xy),2.),.74,1.);
 if(role==5.)col+=outside*vec3(1.,.46,.19)*smoothstep(13.,24.,depth)*.38;
 gl_FragColor=vec4(col*sun*vignette,1.);
}
