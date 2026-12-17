varying vec3 vP,vN,vL;
varying vec2 vUv;
uniform sampler2D pano,grain,mirrorMap;
uniform mat4 mirrorVP;
uniform float age,pulse,kind,layer,outside,mirrored;
vec3 sky(vec3 d){
 vec2 uv=vec2(.49+.53*atan(d.x,-d.z),.061+.96*asin(clamp(d.y,-.99,.99)));
 uv.x+=.006*sin(.08*age);
 return texture2D(pano,clamp(uv,.002,.998)).rgb;
}
float band(float d,float w){return exp(-abs(d)*w);}
vec3 studio(vec3 r){
 float a=sin(2.4*r.x+3.*r.y+.54*r.z+age*.052);
 vec3 env=sky(vec3(r.x,abs(r.y),-abs(r.z)));
 env*=.5+.45*smoothstep(-.5,.9,a);
 env+=vec3(.92,.92,1.)*(band(a-.39,18.)+.74*band(a-.57,83.)+.36*band(a+.19,10.));
 env+=vec3(1.,.43,.22)*band(r.y+.18,32.);
 env+=vec3(.08,.16,.76)*band(a+.7,6.);
 return env;
}
void main(){
 if(mirrored>.5 && vP.y< -3.24)discard;
 vec3 eye=normalize(cameraPosition-vP);
 vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
 vec3 key=normalize(vec3(.71,.66,-.35));
 vec3 c;
 if(kind==0.){
   c=sky(-eye);
   c=mix(c,c.bgr,.27*pulse);
 }else if(kind==1.){
   vec4 st=mirrorVP*vec4(vP,1.);
   vec2 uv=st.xy/st.w*.5+.5;
   vec2 point=vP.xz*vec2(.004,.032);
   vec3 rip=texture2D(grain,point*.24+age*.002).rgb-.5;
   rip+=.46*(texture2D(grain,point*1.2-age*.001).rgb-.5);
   float w=max(.003,.026-abs(eye.y)*.036);
   uv+=rip.xy*vec2(.006,w);
   c=texture2D(mirrorMap,uv).rgb;
   float fresnel=pow(1.-abs(eye.y),3.);
   c*=vec3(.62,.68,.79)*(.61+.45*fresnel);
   c+=vec3(.035,.054,.12)*(.55+rip.g);
   c+=vec3(1.,.47,.13)*band(vP.x-11.+rip.x*6.,1.7)*(.23+rip.y)*smoothstep(-80.,-63.,vP.z);
 }else{
   vec3 nor=normalize(n);
   vec3 reflected=reflect(-eye,nor);
   vec3 env=studio(reflected);
   float f=pow(clamp(1.-abs(dot(nor,eye)),0.,1.),3.);
   float direct=.5+.5*dot(nor,key);
   float edge=smoothstep(.72,1.,direct);
   float occlusion=(1.-.52*smoothstep(.0,.115,layer))*(.53+.47*smoothstep(-4.,8.,vP.y));
   float r=sin(vP.x*.37+vP.y*.22+layer*5.);
   vec2 q=vL.xy*.72+vL.z*vec2(.064,.117);
   float grainy=texture2D(grain,q*.48).r-.5;
   float rim=exp(-abs(vP.y+3.1)*.49);
   float grooves=texture2D(grain,q*vec2(.005,.22)).g-.5;
   if(kind==2.){
      c=mix(vec3(.009,.016,.087),vec3(.086,.21,1.),direct*direct);
      c+=(.18+.7*f)*env*vec3(.34,.49,1.);
      c+=vec3(.022,.069,.32)*(.6+.5*r);
      c*=occlusion*1.47;
      c+=edge*vec3(.4,.47,.67)*occlusion;
      c*=1.+.11*grooves;
   }else if(kind==3.){
      c=env*1.12+vec3(.075,.09,.16)+f*.25;
   }else if(kind==4.){
      c=mix(vec3(.17,.134,.147),vec3(1.23,1.07,.9),direct)*occlusion*1.64;
      c+=vec3(.12,.16,.36)*f;
   }else if(kind==5.){
      c=vec3(1.,.20,.046)*(.48+direct*.94)+env*.23;
   }else if(kind==6.){
      c=vec3(.028,.038,.075)+env*.17+vec3(.19,.21,.3)*direct*direct*occlusion;
   }else{
      c=sky(refract(-eye,nor,.68))*.66+env*(.5+f)+vec3(.05,.115,.22);
   }
   c+=vec3(1.,.44,.19)*.48*pow(max(0.,dot(reflected,key)),12.);
   c+=vec3(.04,.1,.34)*pulse*direct;
   if(abs(vL.z)<.15 && (kind==2.||kind==4.)){
    float contour=length(vec2((vL.x-.64)*.9,max(0.,vL.y-1.16)));
    float frequency=(vL.y+.15*vL.x)*143.;
    float brushed=sin(frequency)*.055*(1.-smoothstep(1.,3.4,fwidth(frequency)));
    c*=1.+brushed;
   }
   c*=1.+grainy*.092;
   c*=1.-.45*rim;
   float fog=smoothstep(26.,125.,length(cameraPosition-vP))*.76;
   c=mix(c,sky(-eye),fog*(.45+.54*exp(-abs(vP.y)*.05)));
 }
 float glow=exp(-length(eye.xy+vec2(.33,.018))*5.2);
 c+=vec3(.235,.083,.038)*glow;
 // Narrow sun wash on the low edges of the cut, before the haze.
 float low=exp(-abs(vP.y+.9)*.34);
 if(kind>1.) c+=low*vec3(1.,.34,.12)*.28*smoothstep(5.,19.,vP.x);
 c+=.018*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 gl_FragColor=vec4(c*(.025+.975*outside),1.);
}
