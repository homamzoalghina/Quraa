import React,{useState,useEffect,useMemo,useRef} from 'react';
import {View, Text, Image, ScrollView, FlatList, Pressable, Modal, TextInput, useWindowDimensions, useColorScheme, StatusBar, Share, PanResponder, I18nManager, Animated, AppState, BackHandler, Platform, Alert} from 'react-native';
import {SafeAreaProvider,useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFonts} from 'expo-font';
import * as Font from 'expo-font';
import PAGE_FONTS from './pageFontSources';
import {Ionicons} from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import {captureRef} from 'react-native-view-shot';
import RNShare from 'react-native-share';
import * as Notifications from 'expo-notifications';
import {Audio} from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {signInWithGoogle,signOut,getCurrentUser,onAuthChange,getMembership} from './auth';
import {pullAll,pushAll,pullMemo,pushMemo,getProfile,setUsername,getRecordingRatio,publishRecording,unpublishRecording,fetchPublicRecordings,requestRecording,fetchMyRequests,decideRequest,fetchMyPublished,uploadForApproval,playUrlFor,confirmDelivery,getFirstActiveDay} from './sync';
import * as CM from './communities';
import PAGES from './pages.json';
import META from './chapters.json';
import TR from './trans.json';

I18nManager.allowRTL(false);I18nManager.forceRTL(false);
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowAlert:true,shouldShowBanner:true,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false})});
const L={direction:'ltr'};
const CH=META.c, MARK=/^[٠-٩]+$/;
function CAvatar({u,n,s=52}){return <View style={{width:s,height:s,borderRadius:s/2,backgroundColor:'#1F4D36',borderWidth:1.5,borderColor:'#C9A227',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>{u?<Image source={{uri:u}} style={{width:s,height:s}}/>:<Text style={{color:'#F3DC8A',fontSize:s*0.38,fontWeight:'700'}}>{String(n||'?').trim().charAt(0)||'؟'}</Text>}</View>;}
const BASMALA_GLYPHS=((PAGES[0].find(l=>l.k==='a')||{}).w||[]).filter(w=>w[1]===1&&w[2]===1&&!MARK.test(w[0])).map(w=>w[3]).join(' ');
const norm=s=>s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const AY=new Map();
PAGES.forEach((pg,i)=>pg.forEach(l=>l.k==='a'&&l.w.forEach(([t,s,a])=>{
  const k=s+':'+a;let o=AY.get(k);if(!o){o={s,a,p:i+1,t:''};AY.set(k,o);}
  if(!MARK.test(t))o.t+=(o.t?' ':'')+t;})));
const AYL=[...AY.values()];
const recPagesOf=(x)=>{const out=new Set();AYL.forEach(y=>{if(y.s===x.surah&&y.a>=x.fromAyah&&y.a<=x.toAyah)out.add(y.p);});return [...out];};
const MAXE=[12.44, 15.14, 17.2, 18.17, 16.61, 19.5, 18.64, 17.6, 16.87, 18.23, 17.35, 16.77, 17.08, 17.11, 16.68, 16.63, 17.35, 17.12, 19.5, 18.33, 17.29, 17.85, 17.47, 17.01, 17.08, 17.64, 20.41, 16.62, 17.82, 20.23, 16.19, 15.93, 17.7, 16.47, 17.99, 19.56, 19.41, 18.17, 17.18, 16.12, 15.83, 17.66, 16.8, 16.75, 16.2, 14.53, 17.24, 17.21, 17.18, 19.25, 17.94, 17.72, 17.43, 18.26, 17.45, 18.44, 18.1, 17.64, 17.94, 17.6, 17.32, 18.69, 18.24, 17.72, 17.89, 17.3, 15.96, 17.31, 13.59, 17.62, 18.2, 17.39, 18.61, 16.31, 17.16, 16.45, 20.14, 17.5, 14.91, 16.33, 14.6, 16.04, 16.19, 16.46, 16.9, 17.66, 20.44, 15.95, 17.86, 19.99, 17.58, 17.91, 16.14, 18.85, 15.88, 16.67, 16.03, 16.38, 16.67, 18.3, 17.3, 17.79, 18.5, 17.47, 16.93, 18.19, 19.64, 17.51, 16.84, 15.37, 17.66, 16.44, 15.85, 16.83, 15.96, 19.71, 19.82, 19.82, 17.17, 16.5, 15.08, 17.17, 19.94, 18.58, 18.05, 17.42, 20.2, 18.48, 17.96, 20.36, 18.56, 18.63, 17.81, 17.94, 19.49, 17.11, 16.77, 17.61, 18.74, 17.85, 18.0, 17.86, 18.25, 17.59, 14.39, 16.54, 16.92, 16.95, 17.4, 19.59, 17.4, 19.68, 18.06, 18.62, 18.69, 21.34, 17.55, 17.98, 16.55, 15.67, 15.78, 18.06, 17.08, 16.82, 18.01, 17.15, 17.5, 17.27, 18.28, 16.1, 15.65, 18.77, 17.08, 19.68, 17.83, 17.58, 16.87, 16.89, 17.18, 16.34, 15.5, 16.85, 17.41, 17.78, 17.03, 18.38, 17.2, 15.62, 19.29, 16.48, 15.77, 15.21, 16.51, 16.59, 14.79, 16.83, 16.57, 16.54, 18.16, 18.27, 17.15, 16.92, 18.59, 17.13, 17.09, 17.71, 16.09, 18.63, 16.78, 16.29, 18.77, 17.9, 19.52, 19.17, 18.32, 15.41, 18.84, 18.03, 19.11, 18.52, 18.57, 17.67, 18.05, 18.16, 18.24, 17.42, 18.98, 19.0, 17.18, 19.09, 17.83, 17.73, 17.2, 17.4, 17.26, 18.85, 17.28, 17.53, 19.83, 17.17, 19.04, 18.08, 17.59, 15.89, 17.91, 18.18, 17.74, 16.97, 19.02, 17.69, 20.14, 21.1, 18.85, 18.13, 15.4, 17.78, 17.61, 17.03, 17.75, 17.77, 16.59, 17.32, 18.8, 18.39, 18.01, 18.51, 17.93, 15.18, 17.08, 17.37, 17.5, 18.43, 18.77, 19.06, 17.13, 16.98, 17.28, 17.33, 16.4, 18.48, 17.46, 18.1, 19.29, 17.52, 18.42, 19.9, 18.62, 17.5, 18.65, 19.17, 17.97, 17.75, 19.13, 17.08, 16.98, 16.96, 18.62, 18.95, 18.34, 18.76, 18.37, 18.64, 19.84, 20.57, 16.24, 16.77, 19.11, 18.92, 19.27, 18.68, 16.83, 17.55, 18.19, 18.63, 17.82, 18.83, 19.17, 18.0, 18.62, 17.56, 18.92, 16.08, 18.78, 17.31, 16.26, 19.32, 17.26, 17.63, 15.84, 14.57, 18.01, 16.73, 19.1, 17.38, 16.01, 18.42, 17.82, 17.03, 15.68, 18.67, 17.12, 16.87, 19.08, 19.72, 19.93, 18.55, 17.84, 17.26, 17.83, 19.68, 18.85, 18.99, 17.79, 18.86, 20.86, 19.64, 19.96, 17.07, 18.09, 17.21, 16.67, 17.91, 16.32, 18.91, 16.93, 16.46, 19.55, 18.91, 19.16, 17.88, 19.75, 18.3, 18.24, 18.95, 18.95, 18.38, 20.64, 18.14, 18.32, 20.33, 16.77, 16.96, 19.04, 18.45, 18.78, 16.63, 18.93, 16.53, 16.79, 16.65, 17.6, 18.68, 17.54, 18.01, 17.9, 17.4, 17.43, 16.11, 16.31, 16.16, 15.79, 16.57, 17.87, 17.01, 18.57, 16.82, 17.19, 17.91, 18.86, 17.17, 18.55, 18.77, 18.59, 17.49, 18.78, 17.45, 17.26, 17.35, 18.8, 18.04, 17.66, 16.64, 18.54, 16.95, 17.58, 18.36, 18.67, 17.65, 18.09, 17.18, 17.78, 18.32, 18.73, 19.67, 18.86, 17.45, 18.23, 16.74, 18.85, 17.23, 17.62, 17.49, 17.9, 18.01, 17.1, 19.97, 19.77, 18.3, 18.79, 17.17, 17.96, 19.62, 20.21, 20.12, 20.48, 18.84, 19.74, 19.95, 18.48, 19.54, 18.12, 16.77, 18.0, 17.56, 17.93, 16.74, 17.58, 18.08, 16.49, 18.36, 16.51, 16.66, 15.66, 16.65, 16.82, 16.8, 18.51, 17.89, 19.51, 17.07, 18.62, 17.37, 18.03, 17.68, 16.53, 19.39, 19.89, 17.78, 18.58, 17.43, 18.06, 18.55, 17.23, 17.16, 19.43, 17.71, 18.73, 16.83, 20.36, 17.72, 20.56, 19.94, 19.38, 19.71, 18.48, 18.07, 20.46, 19.77, 16.85, 17.94, 19.08, 18.93, 18.68, 18.02, 18.82, 19.86, 18.53, 18.89, 20.36, 18.87, 19.24, 19.17, 19.15, 19.35, 19.17, 19.43, 19.18, 18.91, 19.17, 19.45, 16.98, 19.12, 18.97, 19.14, 19.84, 19.86, 19.23, 19.04, 19.98, 17.57, 17.71, 18.69, 19.24, 21.09, 17.95, 18.4, 17.46, 16.78, 19.2, 20.07, 18.36, 21.57, 18.44, 18.28, 16.86, 19.86, 17.05, 18.25, 20.1, 19.5, 17.11, 20.19, 19.15, 19.12, 21.53, 21.24, 20.7, 20.64, 20.26, 21.94, 19.32, 19.6, 18.85, 19.58, 20.63, 21.54, 21.62, 21.55, 21.53, 18.47, 19.0, 20.35, 19.34, 20.26, 21.69, 20.06, 19.62, 20.71, 19.24, 19.06, 21.35, 19.09, 19.18, 19.64, 20.3, 18.96, 22.27, 18.22, 18.74, 16.72, 17.88, 14.67, 16.35, 14.24];
const NAMES={pub:'الصفحة العامة',reqs:'الطلبات',khatma:'ختمتي',voice:'قرآني بصوتي',home:'الرئيسية',rec:'التسجيل',com:'المجتمعات',more:'المزيد',s:'البحث',b:'علاماتي المرجعية',streak:'الستريك'};
const MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const WD=['سبت','أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة'];
const SN=i=>CH[i-1].n.replace(/آ/g,'ءَا');
const pad2=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const back=(now,n)=>{const d=new Date(now);d.setDate(d.getDate()-n);return dstr(d);};
function stats(days,now){
  const set=new Set(days);const st=set.has(back(now,0))?0:set.has(back(now,1))?1:-1;
  let cur=0;if(st>=0){let n=st;while(set.has(back(now,n)))n++;cur=n-st;}
  const a=[...set].sort();let best=0,run=0,prev=null;
  for(const x of a){const d=new Date(x+'T00:00:00');run=prev&&Math.round((d-prev)/864e5)===1?run+1:1;prev=d;if(run>best)best=run;}
  return {cur,best,total:a.length,set};
}

function Line({l,fs,lh,sel,onTap,c,aw,p,fontFamily,glyphMode}){
  // Words keep their real shape. Gaps between words stretch the line (max 1.4x natural width).
  // Lines that would overflow get a smaller font (same proportions), so no word is cut off.
  // The whole block is centered in the page frame.
  const [nw,setNw]=useState(0);
  const centered=l.c||p<=2;
  const fsEff=nw>aw?fs*(aw/nw)*0.98:fs;
  const S=nw>0?Math.min(aw,nw*1.4*(fsEff/fs)):aw;
  const base={fontFamily:fontFamily||'Hafs',fontSize:fsEff,lineHeight:Math.round(lh*0.95),writingDirection:'rtl',color:c.text,includeFontPadding:false,paddingVertical:0,paddingHorizontal:0};
  const measure={...base,fontSize:fs};
  const word=(t,s,a,g,j)=>{const on=sel&&sel.s===s&&sel.a===a;const m=MARK.test(t);
    return <Text key={j} numberOfLines={1} onPress={()=>onTap(s,a,m)} style={[base,{color:m?c.gold:c.text,backgroundColor:on?c.sel:undefined}]}>{glyphMode?(g||t):t}</Text>;};
  const words=l.w.map(([t,s,a,g],j)=>word(t,s,a,g,j));
  const joined=l.w.map(([t,s,a,g])=>glyphMode?(g||t):t).join(' ');
  return <View style={{height:lh,width:aw,alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
    <View style={{width:S,height:lh,flexDirection:'row-reverse',justifyContent:centered?'center':'space-between',alignItems:'center'}}>{words}</View>
    <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:5000,flexDirection:'row',opacity:0}}>
      <Text onLayout={e=>{const w=e.nativeEvent.layout.width;if(Math.abs(w-nw)>0.5)setNw(w);}} style={measure}>{joined}</Text>
    </View></View>;}

function AyahLine({l,fs,lh,sel,rng,onTap,c,aw,fontFamily,glyphMode}){
  // Each line is drawn once as ONE text run. Its size comes from the precomputed width (l.em),
  // so nothing is measured at run time, words never overlap, and a line never wraps.
  const fam=fontFamily||'Hafs';
  const em=l.em||15.3;
  const size=Math.min(aw/15.3,aw/em*0.98);
  return <View style={{height:lh,width:aw,alignItems:'center',justifyContent:'center'}}>
    <Text numberOfLines={1} style={{width:aw,fontFamily:fam,fontSize:size,lineHeight:Math.round(size*1.9),includeFontPadding:false,color:c.text,writingDirection:'rtl',textAlign:'center'}}>
      {l.w.map(([t,s,a,g],j)=>{const on=(sel&&sel.s===s&&sel.a===a)||!!(rng&&rng.has(s+':'+a));const m=MARK.test(t);
        return <Text key={j} onPress={()=>onTap(s,a,m)} style={{color:m?c.gold:c.text,backgroundColor:on?c.sel:undefined}}>{(glyphMode?(g||t):t)+(j<l.w.length-1?' ':'')}</Text>;})}
    </Text>
  </View>;}

function AyahBlock({items,fs,lh,sel,onTap,c,aw,fontFamily,glyphMode}){
  // All ayah lines of a page run go into one Text, one line per row (line breaks are explicit).
  // Each line is measured first; if the widest line is wider than the frame, the font is reduced
  // for this block so no line wraps into an extra line and nothing is cut.
  const [ws,setWs]=useState([]);
  const fam=fontFamily||'Hafs';
  const mx=ws.length?Math.max(...ws.map(x=>x||0)):0;
  // Widest line is stretched to the frame edges (font grows up to 1.25x, or shrinks to fit).
  const fsEff=mx>0?fs*Math.min((aw*0.97)/mx,1.25):fs;
  const tw=mx>0?Math.min(aw,mx*(fsEff/fs)):undefined;
  const children=[];
  items.forEach((l,li)=>{
    if(li>0)children.push('\n');
    l.w.forEach(([t,s,a,g],j)=>{
      if(j>0)children.push(' ');
      const on=sel&&sel.s===s&&sel.a===a;const m=MARK.test(t);
      children.push(<Text key={li+'-'+j} onPress={()=>onTap(s,a,m)} style={{color:m?c.gold:c.text,backgroundColor:on?c.sel:undefined}}>{glyphMode?(g||t):t}</Text>);
    });
  });
  const mstyle={fontFamily:fam,fontSize:fs,writingDirection:'rtl',includeFontPadding:false,paddingVertical:0,paddingHorizontal:0};
  return <View style={{width:aw,alignItems:'center'}}>
    <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:5000,opacity:0,alignItems:'flex-start'}}>
      {items.map((l,li)=><Text key={li} numberOfLines={1} onLayout={e=>{const w=e.nativeEvent.layout.width;setWs(prev=>{if(prev[li]===w)return prev;const n=[...prev];n[li]=w;return n;});}} style={mstyle}>{l.w.reduce((acc,[t,s,a,g],j)=>{if(j>0)acc.push(' ');acc.push(<Text key={j}>{glyphMode?(g||t):t}</Text>);return acc;},[])}</Text>)}
    </View>
    <Text style={{opacity:mx>0?1:0,width:tw,fontFamily:fam,fontSize:fsEff,lineHeight:Math.round(lh*0.95),writingDirection:'rtl',textAlign:'center',color:c.text,includeFontPadding:false}}>{children}</Text></View>;}

// ---- قص التسجيل فعلياً: نفك الصوت، نقص، ونحفظه WAV (الملف القديم يتحذف) ----

// ---- أدوات الصوت والوقت ----
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function bytesToB64(bytes){let out='';for(let i=0;i<bytes.length;i+=3){const a=bytes[i],b=bytes[i+1],c2=bytes[i+2];out+=B64[a>>2]+B64[((a&3)<<4)|((b||0)>>4)]+(i+1<bytes.length?B64[((b&15)<<2)|((c2||0)>>6)]:'=')+(i+2<bytes.length?B64[c2&63]:'=');}return out;}
function b64ToBytes(b64){const lookup={};for(let i=0;i<B64.length;i++)lookup[B64[i]]=i;const clean=b64.replace(/[^A-Za-z0-9+/]/g,'');const out=new Uint8Array(Math.floor(clean.length*3/4));let p=0;for(let i=0;i<clean.length;i+=4){const e1=lookup[clean[i]],e2=lookup[clean[i+1]],e3=lookup[clean[i+2]],e4=lookup[clean[i+3]];out[p++]=(e1<<2)|(e2>>4);if(i+2<clean.length)out[p++]=((e2&15)<<4)|(e3>>2);if(i+3<clean.length)out[p++]=((e3&3)<<6)|e4;}return out.subarray(0,p);}
function wavFromFloat(chans,sr){const n=chans[0].length,nc=chans.length;const dataLen=n*nc*2;const buf=new ArrayBuffer(44+dataLen);const v=new DataView(buf);
  const w=(o,str)=>{for(let i=0;i<str.length;i++)v.setUint8(o+i,str.charCodeAt(i));};
  w(0,'RIFF');v.setUint32(4,36+dataLen,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,nc,true);v.setUint32(24,sr,true);v.setUint32(28,sr*nc*2,true);v.setUint16(32,nc*2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,dataLen,true);
  let o=44;for(let i=0;i<n;i++)for(let c=0;c<nc;c++){const x=Math.max(-1,Math.min(1,chans[c][i]));v.setInt16(o,x<0?x*0x8000:x*0x7FFF,true);o+=2;}
  return new Uint8Array(buf);}
async function trimRecordingFile(file,startMs,endMs){const {AudioContext}=require('react-native-audio-api');
  const b64=await FileSystem.readAsStringAsync(file,{encoding:'base64'});
  const ctx=new AudioContext();const buf=await ctx.decodeAudioData(b64ToBytes(b64).slice().buffer);
  const sr=buf.sampleRate,nc=buf.numberOfChannels;const a=Math.max(0,Math.floor(startMs/1000*sr));const e=Math.min(buf.length,Math.floor(endMs/1000*sr));
  const chans=[];for(let c=0;c<nc;c++)chans.push(buf.getChannelData(c).slice(a,e));
  const out=dirOf(file)+'trim_'+Date.now()+'.wav';await FileSystem.writeAsStringAsync(out,bytesToB64(wavFromFloat(chans,sr)),{encoding:'base64'});
  await FileSystem.deleteAsync(file,{idempotent:true});return {file:out,durationMs:Math.round((e-a)/sr*1000)};}
function dirOf(f){return f.slice(0,f.lastIndexOf('/')+1);}

function fmtPrecise(sec){const ms=Math.round(sec*1000);const m=Math.floor(ms/60000),s=Math.floor((ms%60000)/1000),r=ms%1000;return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(r).padStart(3,'0');}
function fmtMs(ms){const t=Math.floor((ms||0)/1000);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}

// يقبل: mm:ss.mmm أو ss.mmm أو ss — يرجّع ثواني أو null
function parseTime(s){
  const t=String(s||'').trim().replace(',','.');
  if(!t)return null;
  const parts=t.split(':');
  if(parts.length>2)return null;
  const nums=parts.map(p=>parseFloat(p));
  if(nums.some(v=>isNaN(v)||v<0))return null;
  const sec=parts.length===2?nums[0]*60+nums[1]:nums[0];
  return sec;
}

// ---- اختيار تاريخ الميلاد من قائمة (يوم / شهر / سنة) ----
const MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function DatePick({value,onChange,c}){
  const [open,setOpen]=useState(false);
  const ok=/^\d{4}-\d{2}-\d{2}$/.test(value||'');
  const parts=ok?value.split('-').map(Number):null;
  const now=new Date();
  const years=[];for(let y=now.getFullYear();y>=now.getFullYear()-100;y--)years.push(y);
  const [y,setY]=useState(parts?parts[0]:2004);
  const [m,setM]=useState(parts?parts[1]:1);
  const [d,setD]=useState(parts?parts[2]:1);
  const dim=new Date(y,m,0).getDate();
  const dd=Math.min(d,dim);
  const days=[];for(let i=1;i<=dim;i++)days.push(i);
  const label=ok?(dd+' '+MONTHS_AR[m-1]+' '+y):'اختر تاريخ الميلاد';
  const save=()=>{onChange(y+'-'+String(m).padStart(2,'0')+'-'+String(dd).padStart(2,'0'));setOpen(false);};
  const col=(items,sel,set,lab)=><ScrollView style={{height:220}}>{items.map(v=><BP key={String(v)} onPress={()=>set(v)} style={{paddingVertical:9,alignItems:'center',backgroundColor:sel===v?'#1F4D36':'transparent',borderRadius:10,marginBottom:4}}><Text style={{color:sel===v?'#F3DC8A':c.text}}>{lab?lab(v):String(v)}</Text></BP>)}</ScrollView>;
  return <>
    <BP onPress={()=>{if(ok){setY(parts[0]);setM(parts[1]);setD(parts[2]);}setOpen(true);}} style={{borderWidth:1,borderColor:c.gold,borderRadius:12,padding:12,marginTop:10}}>
      <Text style={{color:ok?c.text:c.sub,textAlign:'right',fontSize:16}}>{label}</Text>
    </BP>
    <Modal visible={open} transparent animationType="fade" onRequestClose={()=>setOpen(false)}>
      <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',padding:20}}>
        <View style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:14}}>
          <Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginBottom:10,fontSize:16}}>تاريخ الميلاد</Text>
          <View style={{flexDirection:'row-reverse'}}>
            <View style={{flex:1,marginLeft:6}}><Text style={{color:c.sub,textAlign:'center',fontSize:12,marginBottom:4}}>اليوم</Text>{col(days,dd,setD)}</View>
            <View style={{flex:1.4,marginLeft:6}}><Text style={{color:c.sub,textAlign:'center',fontSize:12,marginBottom:4}}>الشهر</Text>{col([1,2,3,4,5,6,7,8,9,10,11,12],m,setM,(v)=>MONTHS_AR[v-1])}</View>
            <View style={{flex:1.2}}><Text style={{color:c.sub,textAlign:'center',fontSize:12,marginBottom:4}}>السنة</Text>{col(years,y,setY)}</View>
          </View>
          <View style={{flexDirection:'row-reverse',marginTop:12}}>
            <BP onPress={()=>setOpen(false)} style={{flex:1,marginLeft:6,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:10,alignItems:'center'}}><Text style={{color:c.text}}>إلغاء</Text></BP>
            <BP onPress={save} style={{flex:1,marginRight:6,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:10,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>تأكيد</Text></BP>
          </View>
        </View>
      </View>
    </Modal>
  </>;}

// ---- حفظ القص بصوت أحادي ١٦ كيلوهرتز (حجم أصغر بكثير، والتلاوة تبقى واضحة) ----
function monoWav16kBytes(chans,sr,segs){
  const total=segs.reduce((t,x)=>t+(x.b-x.a),0);
  const ratio=sr/16000;
  const outLen=Math.floor(total/ratio);
  const buf=new ArrayBuffer(44+outLen*2);
  const v=new DataView(buf);
  const w=(o,str)=>{for(let i=0;i<str.length;i++)v.setUint8(o+i,str.charCodeAt(i));};
  w(0,'RIFF');v.setUint32(4,36+outLen*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,16000*2,true);
  v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,outLen*2,true);
  const nc=chans.length;
  let pos=0,j=0,acc=0,n=0;
  const emit=()=>{if(j>=outLen)return;const m=n?acc/n:0;const x=Math.max(-1,Math.min(1,m));v.setInt16(44+j*2,x<0?x*0x8000:x*0x7FFF,true);j++;acc=0;n=0;};
  for(const x of segs){
    for(let i=x.a;i<x.b;i++){
      let m=0;for(let c=0;c<nc;c++)m+=chans[c][i];
      acc+=m/nc;n++;pos++;
      if(pos>=(j+1)*ratio)emit();
    }
  }
  if(n>0)emit();
  return new Uint8Array(buf);
}

// ---- الصفحة العامة للشخص: تسجيلاته المنشورة وزر الطلب ----
function PublicProfile({userId,pubName,c,note,CH,onBack}){
  const [items,setItems]=useState(null);
  const [asked,setAsked]=useState({});
  useEffect(()=>{fetchPublicRecordings(userId).then(setItems).catch(()=>setItems([]));},[userId]);
  const surahName=(n)=>{const x=CH.find(y=>y.id===n);return x?x.n:String(n);};
  const ask=async(r)=>{try{const rid=await requestRecording(r.id);setAsked(p=>({...p,[r.id]:rid||true}));note('تم إرسال الطلب');}
    catch(e){const m=String(e.message||e);note(m.includes('duplicate')||m.includes('unique')?'طلبت هذا التسجيل سابقاً':(m.includes('سجّل')?'سجّل دخول أولاً':'تعذر إرسال الطلب'));}};
  return <FadeIn><ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
    <BP onPress={onBack}><Text style={{color:c.green,fontSize:16}}>رجوع</Text></BP>
    <Text style={{color:c.text,fontSize:20,fontWeight:'700',textAlign:'right',marginTop:10}}>{pubName||'عضو'}</Text>
    <Text style={{color:c.sub,textAlign:'right',marginTop:4}}>التسجيلات المنشورة</Text>
    {items===null&&<Text style={{color:c.sub,textAlign:'center',marginTop:20}}>جاري التحميل...</Text>}
    {items&&items.length===0&&<Text style={{color:c.sub,textAlign:'center',marginTop:20}}>لا توجد تسجيلات منشورة</Text>}
    {items&&items.map((r,ix)=><FadeIn key={r.id} delay={ix*70}><View style={{marginTop:12,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:14}}>
      <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{rangeLabel(r.surah,r.from_ayah,r.to_surah,r.to_ayah,CH)}</Text>
      <Text style={{color:c.sub,textAlign:'right',marginTop:4,fontSize:12}}>{'القارئ: '+r.reader_name+'  •  '+fmtMs(r.duration_ms)}</Text>
      <BP onPress={()=>{if(asked[r.id]){const rid=asked[r.id];decideRequest(rid,'cancel').then(()=>{setAsked(p=>{const n={...p};delete n[r.id];return n;});note('تم إلغاء الطلب');}).catch(()=>note('تعذر إلغاء الطلب'));}else ask(r);}} style={{marginTop:10,backgroundColor:asked[r.id]?'transparent':'#1F4D36',borderWidth:asked[r.id]?1.5:0,borderColor:'#B3261E',borderRadius:12,paddingVertical:10,alignItems:'center'}}>
        <Text style={{color:asked[r.id]?'#B3261E':'#FFFFFF'}}>{asked[r.id]?'إلغاء الطلب':'طلب الحصول على التسجيل'}</Text>
      </BP>
    </View></FadeIn>)}
  </ScrollView></FadeIn>;
}

// ---- طلباتي: الواردة (تقبل أو ترفض) والمرسلة (تقدر تلغي المعلّقة) ----
// ---- مشغّل للتسجيلات المحمّلة: زر تشغيل وإيقاف، وشريط موجي يتقدم مع التشغيل ----
function DlPlayer({item,c,note}){
  const [sound,setSound]=useState(null);
  const [playing,setPlaying]=useState(false);
  const [pos,setPos]=useState(0);
  useEffect(()=>()=>{if(sound)sound.unloadAsync().catch(()=>{});},[sound]);
  const toggle=async()=>{try{
      if(sound&&playing){await sound.pauseAsync();setPlaying(false);return;}
      if(sound){await sound.playAsync();setPlaying(true);return;}
      const {sound:snd}=await Audio.Sound.createAsync({uri:item.file},{shouldPlay:true});
      snd.setOnPlaybackStatusUpdate(st=>{if(st.isLoaded){setPos(st.durationMillis?st.positionMillis/st.durationMillis:0);if(st.didJustFinish){setPlaying(false);setPos(0);}}});
      setSound(snd);setPlaying(true);
    }catch(e){note('تعذر تشغيل التسجيل');}};
  const bars=Array.from({length:40},(_,i)=>6+Math.abs(Math.sin(i*1.7+item.id.length))*18);
  const done=Math.floor(pos*bars.length);
  return <View style={{marginTop:10,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:12}}>
    <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
      <Text style={{color:c.text,fontWeight:'700',flex:1,textAlign:'right'}}>{item.name}</Text>
      <Ionicons name="checkmark-circle" size={20} color={c.green}/>
    </View>
    <View style={{flexDirection:'row-reverse',alignItems:'center',marginTop:10}}>
      <BP onPress={toggle} style={{width:44,height:44,borderRadius:22,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name={playing?'pause':'play'} size={20} color="#F3DC8A"/></BP>
      <View style={{flex:1,flexDirection:'row-reverse',alignItems:'flex-end',height:36,marginRight:10}}>
        {bars.map((h,i)=><View key={i} style={{flex:1,marginHorizontal:1,height:h,borderRadius:2,backgroundColor:i<done?c.green:c.gold}}/>)}
      </View>
    </View>
    <Text style={{color:c.sub,textAlign:'right',fontSize:12,marginTop:6}}>{fmtMs(item.durationMs||0)}</Text>
  </View>;
}

function RequestsScreen({c,note,CH,mode}){
  const [data,setData]=useState(null);
  const load=()=>{fetchMyRequests().then(setData).catch(()=>setData({sent:[],received:[]}));};
  useEffect(()=>{load();},[]);
  const act=async(r,dec)=>{
    try{
      if(dec==='approve'){
        // قبل الموافقة نرفع الملف من جهازك، وإذا فشل الرفع ما تنوافق
        const raw=await AsyncStorage.getItem('recs');const arr=JSON.parse(raw||'[]');
        const local=arr.find(x=>x.remoteId===r.recording_id);
        if(!local||!local.file){note('الملف غير موجود على هذا الجهاز');return;}
        note('جاري رفع الملف...');
        await uploadForApproval(local.file,r.recording_id);
      }
      await decideRequest(r.id,dec);
      note(dec==='approve'?'تمت الموافقة':dec==='reject'?'تم الرفض':'تم إلغاء الطلب');load();
    }catch(e){note('تعذر تنفيذ الإجراء، تأكد من الاتصال');}
  };
  const listen=async(r)=>{try{
      const url=await playUrlFor(r.recordings.storage_path);
      const {sound}=await Audio.Sound.createAsync({uri:url});
      await sound.playAsync();
    }catch(e){note('تعذر تشغيل التسجيل');}};
  const confirm=async(r)=>{try{
      const url=await playUrlFor(r.recordings.storage_path);
      const dir=FileSystem.documentDirectory+'downloads/';
      await FileSystem.makeDirectoryAsync(dir,{intermediates:true}).catch(()=>{});
      const ext=/\.wav$/i.test(r.recordings.storage_path)?'wav':'m4a';
      const file=dir+r.id+'.'+ext;
      const res=await FileSystem.downloadAsync(url,file);
      if(!res||res.status!==200) throw new Error('download');
      await confirmDelivery(r.id);
      const cur=JSON.parse((await AsyncStorage.getItem('downloads'))||'[]');
      cur.unshift({id:r.id,name:label(r),file,durationMs:r.recordings.duration_ms||0});
      await AsyncStorage.setItem('downloads',JSON.stringify(cur));
      note('تم التحميل إلى الجوال، والملف انحذف من السيرفر');load();
    }catch(e){note('تعذر التحميل، تأكد من الاتصال');}};
  const st={pending:'قيد الانتظار',approved:'تمت الموافقة',rejected:'مرفوض',cancelled:'ملغي',delivered:'تم التسليم'};
  const label=(r)=>{const x=r.recordings||{};return rangeLabel(x.surah,x.from_ayah,x.to_surah,x.to_ayah,CH);};
  const card={marginTop:10,backgroundColor:c.head,borderRadius:14,borderWidth:1,borderColor:c.gold,padding:12};
  return <FadeIn><ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
    {mode!=='sent'&&<><Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>الطلبات الواردة</Text>
    {data&&data.received.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لا توجد طلبات واردة</Text>}
    {data&&data.received.map(r=><View key={r.id} style={card}>
      <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{label(r)}</Text>
      <Text style={{color:c.text,textAlign:'right',marginTop:4,fontSize:13}}>{'الطالب: '+(r.requester_name||'مستخدم')}</Text>
      <Text style={{color:c.sub,textAlign:'right',marginTop:4,fontSize:12}}>{st[r.status]||r.status}</Text>
      {r.status==='pending'&&<View style={{flexDirection:'row-reverse',marginTop:10}}>
        <BP onPress={()=>act(r,'approve')} style={{flex:1,marginLeft:6,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>موافقة</Text></BP>
        <BP onPress={()=>act(r,'reject')} style={{flex:1,marginRight:6,borderWidth:1.5,borderColor:'#B3261E',borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:'#B3261E'}}>رفض</Text></BP>
      </View>}
    </View>)}
    </>}
    {mode!=='received'&&<><Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right',marginTop:22}}>الطلبات المرسلة</Text>
    {data&&data.sent.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لم ترسل أي طلب</Text>}
    {data&&data.sent.map(r=><View key={r.id} style={card}>
      <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{label(r)}</Text>
      <Text style={{color:c.sub,textAlign:'right',marginTop:4,fontSize:12}}>{st[r.status]||r.status}</Text>
      {r.status==='approved'&&<View style={{flexDirection:'row-reverse',marginTop:10}}>
        <BP onPress={()=>listen(r)} style={{flex:1,marginLeft:6,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>استماع</Text></BP>
        <BP onPress={()=>confirm(r)} style={{flex:1,marginRight:6,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:9,alignItems:'center',flexDirection:'row-reverse',justifyContent:'center'}}><Ionicons name="download-outline" size={16} color={c.text}/><Text style={{color:c.text,marginRight:6}}>تحميل</Text></BP>
      </View>}
            {r.status==='pending'&&<BP onPress={()=>act(r,'cancel')} style={{marginTop:10,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:c.text}}>إلغاء الطلب</Text></BP>}
    </View>)}
    </>}
  </ScrollView></FadeIn>;
}

// ---- تسجيلاتي المنشورة (تظهر في الحساب، ويمكن إلغاء نشرها من هنا) ----
function MyPublished({c,note,CH}){
  const [rows,setRows]=useState(null);
  const load=()=>{fetchMyPublished().then(setRows).catch(()=>setRows([]));};
  useEffect(()=>{load();},[]);
  const cancel=async(r)=>{try{await unpublishRecording(r.id);note('تم إلغاء النشر');load();}catch(e){note('تعذر إلغاء النشر');}};
  const surahName=(n)=>{const x=CH.find(y=>y.id===n);return x?x.n:String(n);};
  return <View style={{marginTop:16,width:'100%',backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16}}>
    <Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right'}}>تسجيلاتي المنشورة</Text>
    {rows===null&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>جاري التحميل...</Text>}
    {rows&&rows.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لم تنشر أي تسجيل</Text>}
    {rows&&rows.map(r=><View key={r.id} style={{marginTop:10,borderTopWidth:0.5,borderColor:c.gold,paddingTop:10}}>
      <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{rangeLabel(r.surah,r.from_ayah,r.to_surah,r.to_ayah,CH)}</Text>
      <Text style={{color:c.sub,textAlign:'right',marginTop:4,fontSize:12}}>{'القارئ: '+r.reader_name+'  •  '+fmtMs(r.duration_ms)}</Text>
      <BP onPress={()=>cancel(r)} style={{marginTop:8,alignSelf:'flex-end',minWidth:130,alignItems:'center',borderWidth:1.5,borderColor:'#B3261E',borderRadius:10,paddingVertical:7,paddingHorizontal:16}}><Text numberOfLines={1} style={{color:'#B3261E'}}>إلغاء النشر</Text></BP>
    </View>)}
  </View>;
}

// ---- حركة ظهور ناعمة لكل شاشة (تطلع تدريجياً وتصعد شوي) ----
// ---- اسم النطاق: من سورة وآية إلى سورة وآية ----
function rangeLabel(sur,fa,tsur,ta,CH){
  const a=CH[(sur||1)-1]?CH[(sur||1)-1].n:String(sur);
  const b=CH[(tsur||sur||1)-1]?CH[(tsur||sur||1)-1].n:String(tsur||sur);
  if(!tsur||tsur===sur) return a+' ('+fa+' - '+ta+')';
  return a+' '+fa+' - '+b+' '+ta;
}

const MOTION={reduce:false};
// ---- رقم يعدّ تصاعدياً إلى قيمته ----
function CountUp({value,style}){
  const v=Number(value)||0;
  const av=useRef(new Animated.Value(0)).current;
  const [disp,setDisp]=useState(0);
  useEffect(()=>{
    const id=av.addListener(({value:x})=>setDisp(Math.round(x)));
    Animated.timing(av,{toValue:v,duration:MOTION.reduce?0:700,useNativeDriver:false}).start();
    return()=>av.removeListener(id);
  },[v]);
  return <Text style={style}>{disp}</Text>;
}

// ---- شريط تقدم يتحرك بنعومة ----
function AnimBar({pct,color,h=10}){
  const w=useRef(new Animated.Value(0)).current;
  useEffect(()=>{Animated.timing(w,{toValue:Math.max(0,Math.min(100,pct||0)),duration:MOTION.reduce?0:600,useNativeDriver:false}).start();},[pct]);
  return <View style={{height:h,borderRadius:h/2,backgroundColor:'transparent',overflow:'hidden'}}>
    <Animated.View style={{height:h,backgroundColor:color,width:w.interpolate({inputRange:[0,100],outputRange:['0%','100%']})}}/>
  </View>;
}

// ---- زر بحركة ضغط ناعمة (يصغر قليلاً وهو مضغوط) ----
function BP(props){
  const {style,...rest}=props;
  return <Pressable {...rest} style={(st)=>[typeof style==='function'?style(st):style,{transform:[{scale:(st.pressed&&!MOTION.reduce)?0.96:1}]}]}/>;
}

function FadeIn({children,delay=0,style}){
  const op=useRef(new Animated.Value(0)).current;
  const ty=useRef(new Animated.Value(14)).current;
  useEffect(()=>{
    const d=MOTION.reduce?0:300;
    Animated.parallel([
      Animated.timing(op,{toValue:1,duration:d,delay:MOTION.reduce?0:delay,useNativeDriver:true}),
      Animated.timing(ty,{toValue:0,duration:d,delay:MOTION.reduce?0:delay,useNativeDriver:true}),
    ]).start();
  },[]);
  return <Animated.View style={[{opacity:op,transform:[{translateY:ty}]},style]}>{children}</Animated.View>;
}

function TrimEditor({file,c,note,onSave,onCancel}){
  const {width:W}=useWindowDimensions();
  const barW=W-40;
  const [ready,setReady]=useState(false);
  const [peaks,setPeaks]=useState([]);
  const [segs,setSegs]=useState([]);
  const [sf,setSf]=useState(0),[ef,setEf]=useState(1);
  const [busy,setBusy]=useState(false);
  const [hist,setHist]=useState([]);
  const [zoom,setZoom]=useState(1);
  const [playPos,setPlayPos]=useState(0);
  const contentW=barW*zoom;
  const cwRef=useRef(barW);cwRef.current=contentW;
  const zoomRef=useRef(1);zoomRef.current=zoom;
  const pinchRef=useRef({d:0,z:1});
  const touchDist=(e)=>{const t=e.nativeEvent.touches||[];if(t.length<2)return 0;const dx=t[0].pageX-t[1].pageX,dy=t[0].pageY-t[1].pageY;return Math.sqrt(dx*dx+dy*dy);};
  const pinchPan=useRef(PanResponder.create({
    onStartShouldSetPanResponder:(e)=>(e.nativeEvent.touches||[]).length>=2,
    onMoveShouldSetPanResponder:(e)=>(e.nativeEvent.touches||[]).length>=2,
    onPanResponderGrant:(e)=>{setScrollOn(false);pinchRef.current={d:touchDist(e)||1,z:zoomRef.current};},
    onPanResponderMove:(e)=>{const d=touchDist(e);if(!d)return;const nz=Math.max(1,Math.min(16,pinchRef.current.z*d/pinchRef.current.d));setZoom(nz);},
    onPanResponderRelease:()=>{setScrollOn(true);},
    onPanResponderTerminate:()=>{setScrollOn(true);},
  })).current;
  const undo=()=>{if(!hist.length)return;setSegs(hist[hist.length-1]);setHist(hist.slice(0,-1));setSf(0);setEf(1);};
  const [playing,setPlaying]=useState(false);
  const [editT,setEditT]=useState(null),[draft,setDraft]=useState('');
  const dataRef=useRef({chans:[],sr:44100,len:0});
  const soundRef=useRef(null);
  const sfRef=useRef(0),efRef=useRef(1);
  useEffect(()=>{sfRef.current=sf;},[sf]);
  useEffect(()=>{efRef.current=ef;},[ef]);
  useEffect(()=>{let alive=true;(async()=>{try{
      const {AudioContext}=require('react-native-audio-api');
      const b64=await FileSystem.readAsStringAsync(file,{encoding:'base64'});
      const ctx=new AudioContext();const buf=await ctx.decodeAudioData(b64ToBytes(b64).slice().buffer);
      const chans=[];for(let i=0;i<buf.numberOfChannels;i++)chans.push(buf.getChannelData(i));
      dataRef.current={chans,sr:buf.sampleRate,len:buf.length};
      const bins=180,step=Math.max(1,Math.floor(buf.length/bins));const pk=[];
      for(let i=0;i<bins;i++){let m=0;const a=i*step,e=Math.min(buf.length,a+step);for(let j=a;j<e;j+=4){const v=Math.abs(chans[0][j]);if(v>m)m=v;}pk.push(m);}
      const mx=Math.max(...pk,0.0001);
      if(alive){setPeaks(pk.map(v=>v/mx));setSegs([{a:0,b:buf.length}]);setReady(true);}
    }catch(e){if(alive)note('تعذر فتح التسجيل');}})();
    return()=>{alive=false;try{soundRef.current&&soundRef.current.unloadAsync();}catch(e){}};},[file]);

  const keptLen=(sg)=>sg.reduce((t,x)=>t+(x.b-x.a),0);
  const sampleAt=(sg,f)=>{let t=Math.max(0,Math.min(1,f))*keptLen(sg);for(const x of sg){const L=x.b-x.a;if(t<=L)return x.a+t;t-=L;}return sg.length?sg[sg.length-1].b:0;};
  const subtract=(sg,s0,s1)=>{const out=[];sg.forEach(x=>{if(x.b<=s0||x.a>=s1){out.push(x);return;}if(x.a<s0)out.push({a:x.a,b:s0});if(x.b>s1)out.push({a:s1,b:x.b});});return out;};
  const intersect=(sg,s0,s1)=>{const out=[];sg.forEach(x=>{const a=Math.max(x.a,s0),b=Math.min(x.b,s1);if(a<b)out.push({a,b});});return out;};
  const bounds=()=>{const s0=sampleAt(segs,sfRef.current),s1=sampleAt(segs,efRef.current);return [Math.floor(s0),Math.floor(s1)];};
  const wavOf=(sg)=>{const {chans,sr}=dataRef.current;const K=keptLen(sg);const out=chans.map(()=>new Float32Array(K));
    chans.forEach((ch,ci)=>{let o=0;sg.forEach(x=>{out[ci].set(ch.subarray(x.a,x.b),o);o+=x.b-x.a;});});
    return wavFromFloat(out,sr);};

  const deleteSel=()=>{const [s0,s1]=bounds();if(s1-s0<100){note('حدد منطقة أوسع');return;}const next=subtract(segs,s0,s1);if(!next.length){note('ما يصير تحذف كل التسجيل');return;}setHist(h=>[...h,segs]);setSegs(next);setSf(0);setEf(1);};
  const deleteOut=()=>{const [s0,s1]=bounds();if(s1-s0<100){note('حدد منطقة أوسع');return;}const next=intersect(segs,s0,s1);if(!next.length){note('المنطقة فاضية');return;}setHist(h=>[...h,segs]);setSegs(next);setSf(0);setEf(1);};
  const preview=async()=>{try{if(playing){await soundRef.current.stopAsync();setPlaying(false);return;}
    const [s0,s1]=bounds();const bytes=wavOf(intersect(segs,s0,s1));const tmp=FileSystem.cacheDirectory+'preview_'+Date.now()+'.wav';
    await FileSystem.writeAsStringAsync(tmp,bytesToB64(bytes),{encoding:'base64'});
    const {sound}=await Audio.Sound.createAsync({uri:tmp});soundRef.current=sound;
    sound.setOnPlaybackStatusUpdate((st)=>{if(st.isLoaded&&st.durationMillis)setPlayPos(st.positionMillis/st.durationMillis);if(st.didJustFinish){setPlaying(false);setPlayPos(0);}});await sound.playAsync();setPlaying(true);}catch(e){note('تعذرت المعاينة');}};
  const save=async()=>{setBusy(true);try{const out=dataRef.current;const dir=FileSystem.documentDirectory+'recordings/';await FileSystem.makeDirectoryAsync(dir,{intermediates:true}).catch(()=>{});
    const f=dir+'rec_'+Date.now()+'.wav';await FileSystem.writeAsStringAsync(f,bytesToB64(monoWav16kBytes(dataRef.current.chans,dataRef.current.sr,segs)),{encoding:'base64'});
    const dur=Math.round(keptLen(segs)/out.sr*1000);onSave(f,dur);}catch(e){note('تعذر الحفظ');}setBusy(false);};

  // المؤشرات تتحرك بالإصبع
  // المؤشرات تتحرك عبر Animated بدون إعادة رسم، وتُحفظ القيمة عند الإفلات
  const sPx=useRef(new Animated.Value(-12)).current;
  const ePx=useRef(new Animated.Value(barW-12)).current;
  useEffect(()=>{sPx.setValue(sf*contentW-12);},[sf,contentW]);
  useEffect(()=>{ePx.setValue(ef*contentW-12);},[ef,contentW]);
  const [scrollOn,setScrollOn]=useState(true);
  const dragS=useRef(0),dragE=useRef(0);
  const panS=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onPanResponderGrant:()=>{dragS.current=sfRef.current;setScrollOn(false);},
    onPanResponderMove:(_,g)=>{const v=Math.max(0,Math.min(efRef.current-0.0001,dragS.current+g.dx/cwRef.current));sfRef.current=v;sPx.setValue(v*cwRef.current-12);},
    onPanResponderRelease:()=>{setSf(sfRef.current);setScrollOn(true);},
    onPanResponderTerminate:()=>{setSf(sfRef.current);setScrollOn(true);},
  })).current;
  const panE=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onPanResponderGrant:()=>{dragE.current=efRef.current;setScrollOn(false);},
    onPanResponderMove:(_,g)=>{const v=Math.min(1,Math.max(sfRef.current+0.0001,dragE.current+g.dx/barW));efRef.current=v;ePx.setValue(v*barW-12);},
    onPanResponderRelease:()=>{setEf(efRef.current);setScrollOn(true);},
    onPanResponderTerminate:()=>{setEf(efRef.current);setScrollOn(true);},
  })).current;

  // كتابة الوقت يدوياً (mm:ss.mmm)
  const commitTime=(which)=>{const sec=parseTime(draft);setEditT(null);if(sec===null){note('صيغة الوقت غلط، مثال 00:01.250');return;}
    const total=keptLen(segs)/(dataRef.current.sr||44100);if(!total)return;const r=Math.max(0,Math.min(1,sec/total));
    if(which==='s'){setSf(Math.max(0,Math.min(r,efRef.current-0.0001)));}else{setEf(Math.min(1,Math.max(r,sfRef.current+0.0001)));}};

  const secOf=(f)=>{const t=f*keptLen(segs)/(dataRef.current.sr||44100);return fmtPrecise(t);};
  const totalStr=fmtPrecise(keptLen(segs)/(dataRef.current.sr||44100));
  // ضبط دقيق: ±10 ملي ثانية
  const nudge=(which,deltaMs)=>{const total=keptLen(segs)/(dataRef.current.sr||44100)*1000;if(!total)return;const d=deltaMs/total;if(which==='s'){setSf(Math.max(0,Math.min(efRef.current-0.0001,sfRef.current+d)));}else{setEf(Math.min(1,Math.max(sfRef.current+0.0001,efRef.current+d)));}};
  const barsCount=peaks.length;
  const keptBins=useMemo(()=>peaks.map((v,i)=>({v,i})).filter(({i})=>{const pos=i/barsCount*dataRef.current.len;return segs.some(x=>pos>=x.a&&pos<x.b);}),[peaks,segs]);
  const bars=useMemo(()=>keptBins.map(({v,i})=><View key={i} style={{flex:1,marginHorizontal:0.5,height:Math.max(6,v*220),backgroundColor:c.green,borderRadius:1}}/>),[keptBins,c.green]);
  return <View style={{flex:1,backgroundColor:c.bg,paddingTop:44,paddingHorizontal:20}}>
    <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
      <BP onPress={onCancel}><Text style={{color:c.sub,fontSize:16}}>إلغاء</Text></BP>
      <Text style={{color:c.text,fontSize:18,fontWeight:'700'}}>اقتصاص الصوت</Text>
      <BP disabled={busy||!ready} onPress={save}><Text style={{color:busy?c.sub:c.green,fontSize:16,fontWeight:'700'}}>{busy?'...':'حفظ'}</Text></BP>
    </View>
    {!ready&&<Text style={{color:c.sub,textAlign:'center',marginTop:40}}>جاري تحميل الموجة...</Text>}
    <ScrollView scrollEnabled={scrollOn} contentContainerStyle={{paddingBottom:160}} showsVerticalScrollIndicator={false}>
    {ready&&<>
      <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',marginTop:20}}><BP onPress={()=>setZoom(z=>Math.max(1,z/1.5))} style={{width:40,height:40,borderRadius:20,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:20}}>−</Text></BP><Text style={{color:c.text,marginHorizontal:14,minWidth:56,textAlign:'center'}}>{zoom.toFixed(1)+'x'}</Text><BP onPress={()=>setZoom(z=>Math.min(16,z*1.5))} style={{width:40,height:40,borderRadius:20,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:20}}>+</Text></BP></View>
        <View {...pinchPan.panHandlers}><ScrollView horizontal scrollEnabled={scrollOn} showsHorizontalScrollIndicator={true} style={{height:240,marginTop:10,flexGrow:0}} contentContainerStyle={{width:contentW}}>
        <View style={{height:240,width:contentW,justifyContent:'center',flexDirection:'row',alignItems:'center'}}>
          {playing&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,width:2,backgroundColor:c.green,left:(sf+(ef-sf)*playPos)*contentW}}/>}
        {bars}
        <Animated.View {...panS.panHandlers} style={{position:'absolute',left:sPx,top:0,bottom:0,width:24,alignItems:'center'}}>
          <View style={{width:3,flex:1,backgroundColor:'#3B6FD8'}}/><View style={{position:'absolute',top:-6,width:16,height:16,borderRadius:8,backgroundColor:'#3B6FD8'}}/>
        </Animated.View>
        <Animated.View {...panE.panHandlers} style={{position:'absolute',left:ePx,top:0,bottom:0,width:24,alignItems:'center'}}>
          <View style={{width:3,flex:1,backgroundColor:'#C0392B'}}/><View style={{position:'absolute',bottom:-6,width:16,height:16,borderRadius:8,backgroundColor:'#C0392B'}}/>
        </Animated.View>
        </View></ScrollView></View>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginTop:14}}>
        {editT==='s'?<TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={()=>commitTime('s')} onBlur={()=>commitTime('s')} keyboardType="numbers-and-punctuation" style={{borderWidth:1.5,borderColor:'#3B6FD8',borderRadius:10,paddingVertical:4,paddingHorizontal:10,minWidth:150,textAlign:'center',color:'#15150F',fontSize:16}}/>
          :<BP onPress={()=>{setDraft(secOf(sf));setEditT('s');}}><Text style={{color:'#3B6FD8',fontSize:16}}>{'البداية: '+secOf(sf)}</Text></BP>}
        {editT==='e'?<TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={()=>commitTime('e')} onBlur={()=>commitTime('e')} keyboardType="numbers-and-punctuation" style={{borderWidth:1.5,borderColor:'#C0392B',borderRadius:10,paddingVertical:4,paddingHorizontal:10,minWidth:150,textAlign:'center',color:'#15150F',fontSize:16}}/>
          :<BP onPress={()=>{setDraft(secOf(ef));setEditT('e');}}><Text style={{color:'#C0392B',fontSize:16}}>{'النهاية: '+secOf(ef)}</Text></BP>}
      </View>
      <Text style={{color:c.text,fontSize:20,fontWeight:'700',textAlign:'center',marginTop:18}}>{totalStr}</Text>
      {[['s','البداية'],['e','النهاية']].map(([w,lbl])=><View key={w} style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginTop:12}}>
        <Text style={{color:c.text}}>{lbl}</Text>
        <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
          <BP onPress={()=>nudge(w,1000)} style={{width:44,height:40,borderRadius:10,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>+1 ث</Text></BP>
          <BP onPress={()=>nudge(w,-1000)} style={{width:44,height:40,borderRadius:10,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center',marginRight:8}}><Text style={{color:c.text}}>−1 ث</Text></BP>
        </View>
      </View>)}
      <View style={{flexDirection:'row-reverse',justifyContent:'space-around',marginTop:26}}>
        <BP onPress={undo} disabled={!hist.length} style={{width:64,height:64,borderRadius:32,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center',marginRight:18,opacity:hist.length?1:0.4}}><Ionicons name="arrow-undo" size={24} color={c.text}/></BP><BP onPress={preview} style={{width:64,height:64,borderRadius:32,backgroundColor:'#1F4D36',alignItems:'center',justifyContent:'center'}}><Ionicons name={playing?'stop':'play'} size={26} color="#F3DC8A"/></BP>
      </View>
      <View style={{marginTop:26}}>
        <BP onPress={deleteSel} style={{borderWidth:1.5,borderColor:c.gold,borderRadius:14,paddingVertical:13,alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>حذف المنطقة المحددة</Text></BP>
        <BP onPress={deleteOut} style={{borderWidth:1.5,borderColor:c.gold,borderRadius:14,paddingVertical:13,alignItems:'center',marginTop:10}}><Text style={{color:c.text,fontSize:16}}>حذف المنطقة الخافتة</Text></BP>
      </View>
    </>}
    </ScrollView>
  </View>;}

// ---- شاشة التسجيل: نطاق، تسجيل، رفع، تسجيلاتي ----
const REC_STORE={current:null};
function RecScreen({c,note,CH,prefill,readerName,ctrl,onStatus,compact,onClose,onOpenFull,initialPhase,initialDur,editingP,setEditingP}){
  const [editingL,setEditingL]=useState(null);
  const editing=editingP!==undefined?editingP:editingL;
  const setEditing=setEditingP||setEditingL;
  const cardS={backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:16,marginTop:12};
  useEffect(()=>{if(onStatus)onStatus(phase,dur);},[phase,dur]);
  const recRef=REC_STORE;
  const [dur,setDur]=useState(initialDur||0);
  const [bars,setBars]=useState(Array(25).fill(0.04));
  const [phase,setPhase]=useState(initialPhase||'idle');
  const [sur,setSur]=useState(prefill?prefill.s:1),[fromA,setFromA]=useState(prefill?prefill.from:1),[toA,setToA]=useState(prefill?prefill.to:1);
  const [pickSurah,setPickSurah]=useState(false);
  const [people,setPeople]=useState([]),[tab,setTab]=useState(null),[newPerson,setNewPerson]=useState(''),[addingPerson,setAddingPerson]=useState(false);
  const [list,setList]=useState([]);
  const [playingId,setPlayingId]=useState(null);
  const [editId,setEditId]=useState(null),[editName,setEditName]=useState('');
  const [trimId,setTrimId]=useState(null),[trimS,setTrimS]=useState(0),[trimE,setTrimE]=useState(0),[trimBusy,setTrimBusy]=useState(false);
  const [rgId,setRgId]=useState(null),[rgSur,setRgSur]=useState(1),[rgFrom,setRgFrom]=useState(1),[rgTo,setRgTo]=useState(1),[rgPick,setRgPick]=useState(false);
  const rgMax=CH[rgSur-1]?CH[rgSur-1].v:1;
  const openRange=(x)=>{setRgId(x.id);setRgSur(x.surah);setRgFrom(x.fromAyah);setRgTo(x.toAyah);};
  const saveRange=(x)=>{const from=Math.max(1,Math.min(rgFrom,rgMax)),to=Math.max(from,Math.min(rgTo,rgMax));
    const oldAuto=CH[x.surah-1].n+' '+x.fromAyah+' - '+x.toAyah;const newAuto=CH[rgSur-1].n+' '+from+' - '+to;
    saveList(list.map(y=>y.id===x.id?{...y,surah:rgSur,fromAyah:from,toAyah:to,name:y.name===oldAuto?newAuto:y.name}:y));setRgId(null);note('تم تعديل النطاق');};
  const rgStepper=(label,val,set,mn,mx)=><View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:8}}>
    <Text style={{color:c.text}}>{label}</Text>
    <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
      <BP onPress={()=>set(Math.min(mx,val+1))} style={{width:28,height:28,borderRadius:14,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:17}}>+</Text></BP>
      <Text style={{color:c.text,fontSize:16,marginHorizontal:10,minWidth:26,textAlign:'center'}}>{val}</Text>
      <BP onPress={()=>set(Math.max(mn,val-1))} style={{width:28,height:28,borderRadius:14,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:17}}>−</Text></BP>
    </View></View>;
  const playerRef=useRef(null);
  const dir=FileSystem.documentDirectory+'recordings/';
  const surah=CH[sur-1];
  const [surTo,setSurTo]=useState(prefill?prefill.s:1);
  const [pickEnd,setPickEnd]=useState(false);
  const surEnd=CH[surTo-1];
  const maxEnd=surEnd?surEnd.v:1;
  const maxA=surah?surah.v:1;
  useEffect(()=>{AsyncStorage.getItem('recs').then(v=>{if(v)setList(JSON.parse(v));}).catch(()=>{});},[]);
  useEffect(()=>()=>{try{playerRef.current&&playerRef.current.unloadAsync();}catch(e){}},[]);
  useEffect(()=>{AsyncStorage.getItem('recPeople').then(v=>{if(v)setPeople(JSON.parse(v));}).catch(()=>{});},[]);
  const savePeople=(n)=>{setPeople(n);AsyncStorage.setItem('recPeople',JSON.stringify(n)).catch(()=>{});};
  const addPerson=()=>{const nm=newPerson.trim();if(!nm)return;if(people.length>=3){note('أقصى حد 3 قراء إضافيين');return;}if(nm===readerName||people.some(p=>p.name===nm)){note('هذا الاسم مستخدم، اختر اسماً آخر');return;}const p={id:Date.now().toString(),name:nm};savePeople([...people,p]);setTab(p.id);setNewPerson('');setAddingPerson(false);};
  const removePerson=(p)=>{Alert.alert('حذف القارئ','سيتم حذف القارئ "'+p.name+'" وكل تسجيلاته نهائياً.',[{text:'إلغاء',style:'cancel'},{text:'حذف',style:'destructive',onPress:()=>doRemovePerson(p)}]);};
  const doRemovePerson=async(p)=>{for(const x of list.filter(y=>y.personId===p.id)){await FileSystem.deleteAsync(x.file,{idempotent:true}).catch(()=>{});}saveList(list.filter(y=>y.personId!==p.id));savePeople(people.filter(y=>y.id!==p.id));setTab(null);};
  const readerOf=()=>tab===null?readerName:((people.find(p=>p.id===tab)||{}).name||readerName);
  const shown=list.filter(x=>(x.personId||null)===tab).sort((a,b)=>(a.surah-b.surah)||(a.fromAyah-b.fromAyah)||(b.createdAt-a.createdAt));
  const chip=(on)=>({paddingVertical:8,paddingHorizontal:14,borderRadius:14,borderWidth:1.5,borderColor:c.gold,backgroundColor:on?'#1F4D36':'transparent',marginLeft:8});
  const saveList=(next)=>{setList(next);AsyncStorage.setItem('recs',JSON.stringify(next)).catch(()=>{});};
  const ensureDir=async()=>{await FileSystem.makeDirectoryAsync(dir,{intermediates:true}).catch(()=>{});};
  const validRange=()=>{if(fromA<1||toA<fromA||toA>maxA){note('نطاق الآيات غير صحيح');return false;}return true;};
  const group=x=>x.surah+'-'+x.fromAyah+'-'+x.toAyah;

  const start=async()=>{try{if(!validRange())return;const perm=await Audio.requestPermissionsAsync();if(!perm.granted){note('يلزم إذن الميكروفون');return;}
    await Audio.setAudioModeAsync({allowsRecordingIOS:true,playsInSilentModeIOS:true});
    const {recording}=await Audio.Recording.createAsync({...Audio.RecordingOptionsPresets.HIGH_QUALITY,isMeteringEnabled:true},(st)=>{setDur(st.durationMillis||0);if(st.isRecording){const m=typeof st.metering==='number'?st.metering:-160;const lvl=Math.max(0.04,Math.min(1,(m+55)/55));setBars(b=>[...b.slice(1),lvl]);}},80);
    recRef.current=recording;setDur(0);setPhase('rec');}catch(e){note('تعذر بدء التسجيل');}};
  const pause=async()=>{try{await recRef.current.pauseAsync();setPhase('paused');setBars(Array(25).fill(0.04));}catch(e){}};
  const resume=async()=>{try{await recRef.current.startAsync();setPhase('rec');}catch(e){}};
  const finish=async()=>{if(surTo<sur||(surTo===sur&&toA<fromA)){note('نطاق غير صحيح');return;}try{const r=recRef.current;if(!r)return;const d=dur;await r.stopAndUnloadAsync();const uri=r.getURI();recRef.current=null;setPhase('idle');
    if(!uri){note('تعذر حفظ التسجيل');return;}await ensureDir();const id=Date.now().toString();const file=dir+id+'.m4a';
    await FileSystem.copyAsync({from:uri,to:file});
    setEditing({file,mode:'new',meta:{id,createdAt:Date.now(),surah:sur,toSurah:surTo,fromAyah:fromA,toAyah:toA,name:rangeLabel(sur,fromA,surTo,toA,CH),personId:tab,reader:readerOf()}});
    if(onOpenFull)onOpenFull();}catch(e){setPhase('idle');note('تعذر حفظ التسجيل');}};
  if(ctrl)ctrl.current={pause,resume,finish};
  const importFiles=async()=>{try{if(!validRange())return;const res=await DocumentPicker.getDocumentAsync({type:'audio/*',multiple:true,copyToCacheDirectory:true});
    if(res.canceled||!res.assets)return;await ensureDir();const added=[];
    for(const a of res.assets){const id=Date.now().toString()+Math.random().toString(36).slice(2,6);const ext=(a.name||'').split('.').pop()||'m4a';const file=dir+id+'.'+ext;
      await FileSystem.copyAsync({from:a.uri,to:file});added.push({id,file,createdAt:Date.now(),durationMs:0,surah:sur,fromAyah:fromA,toAyah:toA,name:a.name||surah.n,src:'import',main:false,personId:tab,reader:readerOf()});}
    saveList([...added,...list]);note('تم رفع '+added.length+' ملف');}catch(e){note('تعذر رفع الملفات');}};
  const setMain=(x)=>saveList(list.map(y=>group(y)===group(x)?{...y,main:y.id===x.id}:y));
  const play=async(x)=>{try{if(playerRef.current){await playerRef.current.unloadAsync();playerRef.current=null;}
    const {sound}=await Audio.Sound.createAsync({uri:x.file});playerRef.current=sound;
    sound.setOnPlaybackStatusUpdate((st)=>{if(st.didJustFinish)setPlayingId(null);});await sound.playAsync();setPlayingId(x.id);}catch(e){note('تعذر تشغيل التسجيل');}};
  const stopPlay=async()=>{try{if(playerRef.current)await playerRef.current.stopAsync();}catch(e){}setPlayingId(null);};
  const togglePublish=async(x)=>{
      // نغيّر الشكل فوراً عشان ما ينتظر المستخدم، وبعدين نثبّت النتيجة من السيرفر
      if(x.remoteId==='pending')return;
      const wasRemote=x.remoteId;
      saveList(list.map(y=>y.id===x.id?{...y,remoteId:wasRemote?null:'pending'}:y));
      try{
        if(wasRemote){await unpublishRecording(wasRemote,x);note('تم إلغاء النشر');}
        else{const rid=await publishRecording(x);saveList(list.map(y=>y.id===x.id?{...y,remoteId:rid}:y));note('تم النشر');}
      }catch(e){
        saveList(list.map(y=>y.id===x.id?{...y,remoteId:wasRemote||null}:y));
        note(String(e.message||e).includes('سجّل')?'سجّل دخول أولاً':'تعذر النشر، تأكد من الاتصال');
      }};
  const openTrim=(x)=>{setEditing({file:x.file,mode:'edit',item:x});if(onOpenFull)onOpenFull();};
  const applyTrim=async(x)=>{if(trimE<=trimS){note('النهاية لازم تكون بعد البداية');return;}setTrimBusy(true);
    try{const r=await trimRecordingFile(x.file,trimS*1000,trimE*1000);saveList(list.map(y=>y.id===x.id?{...y,file:r.file,durationMs:r.durationMs}:y));setTrimId(null);note('تم القص وحذف الأصل');}
    catch(e){note('تعذر القص: '+(e.message||e));}setTrimBusy(false);};
  const removeRec=async(x)=>{if(playingId===x.id)stopPlay();await FileSystem.deleteAsync(x.file,{idempotent:true}).catch(()=>{});saveList(list.filter(y=>y.id!==x.id));};
  const renameRec=(x)=>{if(!editName.trim())return;saveList(list.map(y=>y.id===x.id?{...y,name:editName.trim()}:y));setEditId(null);setEditName('');};

  const stepper=(label,val,set,mn,mx)=><View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:10}}>
    <Text style={{color:c.text}}>{label}</Text>
    <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
      <BP onPress={()=>set(Math.min(mx,val+1))} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:18}}>+</Text></BP>
      <TextInput key={String(val)} defaultValue={String(val)} keyboardType="number-pad" onEndEditing={(e)=>{const n=parseInt(e.nativeEvent.text,10);if(!isNaN(n))set(Math.max(mn,Math.min(mx,n)));}} style={{color:c.text,fontSize:17,marginHorizontal:10,minWidth:56,textAlign:'center',borderWidth:1,borderColor:c.gold,borderRadius:10,paddingVertical:4,paddingHorizontal:8}}/>
      <BP onPress={()=>set(Math.max(mn,val-1))} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:18}}>−</Text></BP>
    </View></View>;

  if(editing){
    const finishEdit=async(f,dur)=>{try{if(editing.mode==='new'){const m=editing.meta;saveList([{id:m.id,file:f,createdAt:m.createdAt,durationMs:dur,surah:m.surah,toSurah:m.toSurah,fromAyah:m.fromAyah,toAyah:m.toAyah,name:m.name,src:'rec',main:false,personId:m.personId,reader:m.reader},...list]);await FileSystem.deleteAsync(editing.file,{idempotent:true}).catch(()=>{});}
      else{await FileSystem.deleteAsync(editing.file,{idempotent:true}).catch(()=>{});saveList(list.map(y=>y.id===editing.item.id?{...y,file:f,durationMs:dur}:y));}
      setEditing(null);note('تم الحفظ');}catch(e){note('تعذر الحفظ');}};
    const cancelEdit=async()=>{if(editing.mode==='new')await FileSystem.deleteAsync(editing.file,{idempotent:true}).catch(()=>{});setEditing(null);};
    return <TrimEditor file={editing.file} c={c} note={note} onSave={finishEdit} onCancel={cancelEdit}/>;
  }
  if(compact){
    const rName=tab===null?readerName:((people.find(p=>p.id===tab)||{}).name||readerName);
    const cchip=(on)=>({paddingVertical:7,paddingHorizontal:12,borderRadius:14,borderWidth:1.5,borderColor:c.gold,backgroundColor:on?'#1F4D36':'transparent',marginLeft:8});
    return <View style={{backgroundColor:c.page,borderRadius:20,borderWidth:1.5,borderColor:c.gold,padding:14}}>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
        <Text style={{color:c.text,fontWeight:'700'}}>{'القارئ: '+rName}</Text>
        <BP onPress={onClose} hitSlop={10}><Text style={{color:c.green,fontWeight:'700'}}>إغلاق</Text></BP>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0,marginTop:10}} contentContainerStyle={{flexDirection:'row-reverse'}}>
        <BP onPress={()=>setTab(null)} style={cchip(tab===null)}><Text style={{color:tab===null?'#FFFFFF':c.text}}>{readerName}</Text></BP>
        {people.map(p=><BP key={p.id} onPress={()=>setTab(p.id)} style={cchip(tab===p.id)}><Text style={{color:tab===p.id?'#FFFFFF':c.text}}>{p.name}</Text></BP>)}
        {people.length<3&&<BP onPress={()=>setAddingPerson(!addingPerson)} style={cchip(false)}><Text style={{color:c.green,fontWeight:'700'}}>+ قارئ</Text></BP>}
      </ScrollView>
      {addingPerson&&<View style={{flexDirection:'row-reverse',marginTop:8,alignItems:'center'}}>
        <TextInput value={newPerson} onChangeText={setNewPerson} placeholder="اسم القارئ" placeholderTextColor={c.sub} style={{flex:1,borderWidth:1,borderColor:c.gold,borderRadius:10,padding:8,color:c.text,textAlign:'right'}}/>
        <BP onPress={addPerson} style={{marginRight:8,backgroundColor:'#1F4D36',borderRadius:10,paddingVertical:9,paddingHorizontal:12}}><Text style={{color:'#FFFFFF'}}>إضافة</Text></BP>
      </View>}
      <BP onPress={()=>setPickSurah(true)} style={{marginTop:12,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:8,paddingHorizontal:12,flexDirection:'row-reverse',justifyContent:'space-between'}}>
        <Text style={{color:c.text}}>{surah?surah.n:''}</Text><Text style={{color:c.sub}}>تغيير السورة</Text>
      </BP>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginTop:10}}>
        <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
          <Text style={{color:c.sub,marginLeft:6}}>من</Text>
          <BP onPress={()=>{const v=Math.max(1,fromA-1);setFromA(v);}} style={{width:26,height:26,borderRadius:13,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>−</Text></BP>
          <Text style={{color:c.text,marginHorizontal:6,minWidth:20,textAlign:'center'}}>{fromA}</Text>
          <BP onPress={()=>{const v=Math.min(maxA,fromA+1);setFromA(v);if(toA<v)setToA(v);}} style={{width:26,height:26,borderRadius:13,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>+</Text></BP>
        </View>
        <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
          <Text style={{color:c.sub,marginLeft:6}}>إلى</Text>
          <BP onPress={()=>setToA(Math.max(fromA,toA-1))} style={{width:26,height:26,borderRadius:13,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>−</Text></BP>
          <Text style={{color:c.text,marginHorizontal:6,minWidth:20,textAlign:'center'}}>{toA}</Text>
          <BP onPress={()=>setToA(Math.min(maxA,toA+1))} style={{width:26,height:26,borderRadius:13,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>+</Text></BP>
        </View>
      </View>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginTop:14}}>
        <Text style={{color:c.text,fontSize:18,fontWeight:'700'}}>{fmtMs(dur)}</Text>
        <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
          {phase==='idle'&&<BP onPress={start} style={{width:56,height:56,borderRadius:28,backgroundColor:'#1F4D36',alignItems:'center',justifyContent:'center'}}><Ionicons name="play" size={24} color="#F3DC8A"/></BP>}
          {phase!=='idle'&&<>
            <BP onPress={phase==='rec'?pause:resume} style={{width:50,height:50,borderRadius:25,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center',marginLeft:10}}><Ionicons name={phase==='rec'?'pause':'play'} size={22} color={c.text}/></BP>
            <BP onPress={finish} style={{width:50,height:50,borderRadius:12,backgroundColor:'#B3261E',alignItems:'center',justifyContent:'center',marginLeft:10}}><View style={{width:18,height:18,borderRadius:3,backgroundColor:'#FFFFFF'}}/></BP>
          </>}
        </View>
      </View>
      {phase==='idle'&&<BP onPress={importFiles} style={{marginTop:10,alignItems:'center'}}><Text style={{color:c.green,fontSize:13}}>رفع ملفات من الجوال</Text></BP>}
      <Modal visible={pickSurah} transparent animationType="fade" onRequestClose={()=>setPickSurah(false)}>
        <BP style={{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',padding:24}} onPress={()=>setPickSurah(false)}>
          <BP onPress={()=>{}} style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:14,maxHeight:'80%'}}>
            <Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginBottom:8}}>اختر السورة</Text>
            <ScrollView>{CH.map(x=><BP key={x.id} onPress={()=>{setSur(x.id);setFromA(1);setToA(1);setPickSurah(false);}} style={{paddingVertical:10,borderBottomWidth:0.5,borderColor:c.gold}}><Text style={{color:sur===x.id?c.green:c.text,fontWeight:sur===x.id?'700':'400',textAlign:'right'}}>{x.id+'. '+x.n}</Text></BP>)}</ScrollView>
          </BP>
        </BP>
      </Modal>
    </View>;}

  return <ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}} contentContainerStyle={{flexDirection:'row-reverse',paddingBottom:12}}>
      <BP onPress={()=>setTab(null)} style={chip(tab===null)}><Text style={{color:tab===null?'#FFFFFF':c.text}}>أنا</Text></BP>
      {people.map(p=><BP key={p.id} onPress={()=>setTab(p.id)} style={chip(tab===p.id)}><Text style={{color:tab===p.id?'#FFFFFF':c.text}}>{p.name}</Text></BP>)}
      {people.length<3&&<BP onPress={()=>setAddingPerson(!addingPerson)} style={chip(false)}><Text style={{color:c.green,fontWeight:'700'}}>+ شخص</Text></BP>}
    </ScrollView>
    {addingPerson&&<View style={{...cardS,marginTop:0}}>
      <TextInput value={newPerson} onChangeText={setNewPerson} placeholder="اسم الشخص" placeholderTextColor={c.sub} style={{borderWidth:1,borderColor:c.gold,borderRadius:12,padding:10,color:c.text,textAlign:'right'}}/>
      <BP onPress={addPerson} style={{marginTop:10,backgroundColor:'#1F4D36',borderRadius:14,paddingVertical:10,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>إضافة</Text></BP>
    </View>}
    {tab!==null&&<BP onPress={()=>removePerson(people.find(p=>p.id===tab))} style={{alignSelf:'flex-end',marginTop:4}}><Text style={{color:'#B3261E',fontSize:13}}>حذف هذا الشخص وتسجيلاته</Text></BP>}
    <View style={{...cardS}}>
      <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>النطاق</Text>
      <BP onPress={()=>setPickSurah(true)} style={{marginTop:10,borderWidth:1.5,borderColor:c.gold,borderRadius:14,paddingVertical:10,paddingHorizontal:12,flexDirection:'row-reverse',justifyContent:'space-between'}}>
        <Text style={{color:c.text}}>{surah?surah.n:''}</Text><Text style={{color:c.sub}}>تغيير</Text>
      </BP>
      <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:10}}><Text style={{color:c.text}}>إلى سورة</Text><BP onPress={()=>setPickEnd(true)} style={{paddingVertical:8,paddingHorizontal:14,borderWidth:1.5,borderColor:c.gold,borderRadius:12}}><Text style={{color:c.text}}>{surEnd?surEnd.n:''}</Text></BP></View><Modal visible={pickEnd} transparent animationType="fade" onRequestClose={()=>setPickEnd(false)}><BP onPress={()=>setPickEnd(false)} style={{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',padding:24}}><BP onPress={()=>{}} style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:14,maxHeight:'80%'}}><Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginBottom:8}}>اختر سورة النهاية</Text><ScrollView>{CH.map(x=><BP key={x.id} onPress={()=>{setSurTo(x.id);if(x.id===sur&&toA<fromA)setToA(fromA);setPickEnd(false);}} style={{paddingVertical:10,borderBottomWidth:0.5,borderColor:c.gold}}><Text style={{color:surTo===x.id?c.green:c.text,textAlign:'right'}}>{x.id+'. '+x.n}</Text></BP>)}</ScrollView></BP></BP></Modal>
      {stepper('من آية',fromA,(v)=>{setFromA(v);if(toA<v)setToA(v);},1,maxA)}
      {stepper('إلى آية',toA,(v)=>setToA(Math.max(v,surTo===sur?fromA:1)),1,maxEnd)}
    </View>

    <View style={{...cardS,marginTop:14,alignItems:'center'}}>
      <Text style={{color:c.text,fontSize:28,fontWeight:'700'}}>{fmtMs(dur)}</Text>
      <Text style={{color:c.sub,marginTop:4}}>{phase==='rec'?'جاري التسجيل':phase==='paused'?'متوقف مؤقتاً':'جاهز'}</Text>
      <View style={{width:220,height:220,borderRadius:110,borderWidth:2,borderColor:c.gold,backgroundColor:c.bg,alignItems:'center',justifyContent:'center',marginTop:14,overflow:'hidden'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',height:120}}>
          {bars.map((v,i)=><View key={i} style={{width:4,marginHorizontal:1.5,height:Math.max(4,Math.round(v*120)),borderRadius:2,backgroundColor:phase==='rec'?c.green:c.sub,opacity:phase==='idle'?0.35:1}}/>)}
        </View>
      </View>
      <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',marginTop:16}}>
        {phase==='idle'&&<BP onPress={start} style={{width:74,height:74,borderRadius:37,backgroundColor:'#1F4D36',alignItems:'center',justifyContent:'center'}}><Ionicons name="mic" size={30} color="#F3DC8A"/></BP>}
        {phase!=='idle'&&<>
          <BP onPress={phase==='rec'?pause:resume} style={{width:60,height:60,borderRadius:30,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center',marginHorizontal:8}}><Ionicons name={phase==='rec'?'pause':'play'} size={24} color={c.text}/></BP>
          <BP onPress={finish} style={{width:60,height:60,borderRadius:30,backgroundColor:'#B3261E',alignItems:'center',justifyContent:'center',marginHorizontal:8}}><Ionicons name="stop" size={24} color="#fff"/></BP>
        </>}
      </View>
      {phase==='idle'&&<BP onPress={importFiles} style={{marginTop:16,borderWidth:1.5,borderColor:c.gold,borderRadius:14,paddingVertical:10,paddingHorizontal:20}}><Text style={{color:c.text}}>رفع من الجوال</Text></BP>}
    </View>

    <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>تسجيلاتي</Text>
    {shown.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لا يوجد تسجيلات</Text>}
    {shown.map(x=><View key={x.id} style={{...cardS,marginTop:10}}>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
        <BP onPress={()=>setMain(x)} style={{flexDirection:'row-reverse',alignItems:'center'}}>
          <View style={{width:22,height:22,borderRadius:11,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}>{x.main&&<View style={{width:10,height:10,borderRadius:5,backgroundColor:c.green}}/>}</View>
          <Text style={{color:c.sub,fontSize:12,marginRight:6}}>رئيسي</Text>
        </BP>
        <BP onPress={()=>playingId===x.id?stopPlay():play(x)}><Ionicons name={playingId===x.id?'stop-circle-outline':'play-circle-outline'} size={34} color={c.green}/></BP>
      </View>
      {editId===x.id?<View style={{flexDirection:'row-reverse',marginTop:8,alignItems:'center'}}>
        <TextInput value={editName} onChangeText={setEditName} style={{flex:1,borderWidth:1,borderColor:c.gold,borderRadius:10,padding:8,color:c.text,textAlign:'right'}}/>
        <BP onPress={()=>renameRec(x)} style={{marginRight:8}}><Text style={{color:c.green,fontWeight:'700'}}>حفظ</Text></BP>
      </View>:<Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginTop:6}}>{x.name}</Text>}
      <Text style={{color:c.sub,textAlign:'right',fontSize:12,marginTop:2}}>{new Date(x.createdAt).toLocaleDateString('ar')+(x.durationMs?' • '+fmtMs(x.durationMs):'')}</Text>
      <View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:8}}>
        <BP onPress={()=>{setEditId(x.id);setEditName(x.name);}} style={{marginLeft:16,marginBottom:6}}><Text style={{color:c.green,fontSize:13}}>تغيير الاسم</Text></BP>
        <BP onPress={()=>togglePublish(x)} style={{marginLeft:16,marginBottom:6}}><Text numberOfLines={1} style={{color:c.green,fontSize:13}}>{x.remoteId?'إلغاء النشر':'نشر'}</Text></BP>
        <BP onPress={()=>openTrim(x)} style={{marginLeft:16}}><Text style={{color:c.green,fontSize:13}}>قص التسجيل</Text></BP>
        <BP onPress={()=>openRange(x)} style={{marginLeft:16}}><Text style={{color:c.green,fontSize:13}}>تعديل النطاق</Text></BP>
        <BP onPress={()=>removeRec(x)}><Text style={{color:'#B3261E',fontSize:13}}>حذف</Text></BP>
      </View>
      {trimId===x.id&&<View style={{marginTop:10,borderTopWidth:0.5,borderColor:c.gold,paddingTop:8}}>
        <Text style={{color:c.sub,textAlign:'right',fontSize:12}}>{'المدة الأصلية: '+fmtMs(x.durationMs)+' — حدد البداية والنهاية بالثواني'}</Text>
        {rgStepper('البداية (ثانية)',trimS,(v)=>setTrimS(Math.min(v,trimE)),0,Math.max(0,trimE))}
        {rgStepper('النهاية (ثانية)',trimE,(v)=>setTrimE(Math.max(v,trimS)),trimS,Math.round((x.durationMs||0)/1000))}
        <View style={{flexDirection:'row-reverse',marginTop:10}}>
          <BP onPress={()=>setTrimId(null)} style={{flex:1,marginLeft:6,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:c.text}}>إلغاء</Text></BP>
          <BP disabled={trimBusy} onPress={()=>applyTrim(x)} style={{flex:1,marginRight:6,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:9,alignItems:'center',opacity:trimBusy?0.5:1}}><Text style={{color:'#FFFFFF'}}>{trimBusy?'جاري القص...':'حفظ القص'}</Text></BP>
        </View>
      </View>}
      {rgId===x.id&&<View style={{marginTop:10,borderTopWidth:0.5,borderColor:c.gold,paddingTop:8}}>
        <BP onPress={()=>setRgPick(true)} style={{marginTop:6,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:8,paddingHorizontal:12,flexDirection:'row-reverse',justifyContent:'space-between'}}>
          <Text style={{color:c.text}}>{CH[rgSur-1].n}</Text><Text style={{color:c.sub}}>تغيير السورة</Text>
        </BP>
        {rgStepper('من آية',rgFrom,(v)=>{setRgFrom(v);if(rgTo<v)setRgTo(v);},1,rgMax)}
        {rgStepper('إلى آية',rgTo,(v)=>setRgTo(Math.max(v,rgFrom)),1,rgMax)}
        <View style={{flexDirection:'row-reverse',marginTop:10}}>
          <BP onPress={()=>setRgId(null)} style={{flex:1,marginLeft:6,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:c.text}}>إلغاء</Text></BP>
          <BP onPress={()=>saveRange(x)} style={{flex:1,marginRight:6,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:9,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>حفظ النطاق</Text></BP>
        </View>
      </View>}
    </View>)}
  <Modal visible={pickSurah} transparent animationType="fade" onRequestClose={()=>setPickSurah(false)}>
    <BP style={{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',padding:24}} onPress={()=>setPickSurah(false)}>
      <BP onPress={()=>{}} style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:14,maxHeight:'80%'}}>
        <Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginBottom:8}}>اختر السورة</Text>
        <ScrollView>{CH.map(x=><BP key={x.id} onPress={()=>{setSur(x.id);setFromA(1);setToA(1);setPickSurah(false);}} style={{paddingVertical:10,borderBottomWidth:0.5,borderColor:c.gold}}><Text style={{color:sur===x.id?c.green:c.text,fontWeight:sur===x.id?'700':'400',textAlign:'right'}}>{x.id+'. '+x.n}</Text></BP>)}</ScrollView>
      </BP>
    </BP>
  </Modal>
  <Modal visible={rgPick} transparent animationType="fade" onRequestClose={()=>setRgPick(false)}>
    <BP style={{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',padding:24}} onPress={()=>setRgPick(false)}>
      <BP onPress={()=>{}} style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:14,maxHeight:'80%'}}>
        <Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginBottom:8}}>اختر السورة</Text>
        <ScrollView>{CH.map(x=><BP key={x.id} onPress={()=>{setRgSur(x.id);setRgFrom(1);setRgTo(1);setRgPick(false);}} style={{paddingVertical:10,borderBottomWidth:0.5,borderColor:c.gold}}><Text style={{color:rgSur===x.id?c.green:c.text,fontWeight:rgSur===x.id?'700':'400',textAlign:'right'}}>{x.id+'. '+x.n}</Text></BP>)}</ScrollView>
      </BP>
    </BP>
  </Modal>
  </ScrollView>;}

// ---- اختيار تسجيل لآية من المصحف ----
function RecPicker({title,items,c,onClose,onGo}){
  const list=[...items].sort((a,b)=>(a.fromAyah-b.fromAyah)||(b.main?1:0)-(a.main?1:0)||(b.createdAt-a.createdAt));
  const [playing,setPlaying]=useState(null);
  const sref=useRef(null);
  useEffect(()=>()=>{try{sref.current&&sref.current.unloadAsync();}catch(e){}},[]);
  const play=async(x)=>{try{if(sref.current){await sref.current.unloadAsync();sref.current=null;}
    const {sound}=await Audio.Sound.createAsync({uri:x.file});sref.current=sound;
    sound.setOnPlaybackStatusUpdate((st)=>{if(st.didJustFinish)setPlaying(null);});await sound.playAsync();setPlaying(x.id);}catch(e){}};
  const stop=async()=>{try{if(sref.current)await sref.current.stopAsync();}catch(e){}setPlaying(null);};
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <BP style={{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'center',padding:24}} onPress={onClose}>
      <BP onPress={()=>{}} style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16,maxHeight:'80%'}}>
        <Text style={{color:c.text,fontWeight:'700',textAlign:'right',fontSize:16}}>{title}</Text>
        <ScrollView style={{marginTop:10}}>
          {list.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لا توجد تسجيلات لهذه الآية</Text>}
          {list.map(x=><View key={x.id} style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',paddingVertical:10,borderBottomWidth:0.5,borderColor:c.gold}}>
            <BP onPress={()=>playing===x.id?stop():play(x)}><Ionicons name={playing===x.id?'stop-circle-outline':'play-circle-outline'} size={36} color={c.green}/></BP>
            <View style={{flex:1,marginRight:10}}>
              <BP onPress={()=>{const pg=(AYL.find(y=>y.s===x.surah&&y.a===x.fromAyah)||{}).p||1;onClose();if(onGo)onGo(pg);}}><Text style={{color:c.text,textAlign:'right',fontWeight:'700'}}>{x.name}{x.main?'  ★':''}</Text></BP>
              <Text style={{color:c.sub,textAlign:'right',fontSize:12}}>{'القارئ: '+(x.reader||'أنا')+'  •  من آية '+x.fromAyah+' إلى '+x.toAyah}</Text>
            </View>
          </View>)}
        </ScrollView>
        <BP onPress={onClose} style={{marginTop:12,alignItems:'center',paddingVertical:8}}><Text style={{color:c.green,fontWeight:'700'}}>إغلاق</Text></BP>
      </BP>
    </BP>
  </Modal>;}

function Pg({p,w,h,sel,onTap,c,rng}){
  const [fontReady,setFontReady]=useState(false);
  // the basmala uses the Fatiha's own font; wait until it has loaded, then show it
  const pageFontFamily='QPCPage'+p;
  useEffect(()=>{
    let active=true;
    setFontReady(false);
    Font.loadAsync({[pageFontFamily]:PAGE_FONTS[p]})
      .then(()=>{if(active)setFontReady(true);})
      .catch(()=>{if(active)setFontReady(false);});
    return ()=>{active=false;};
  },[p]);
  const lh0=(h-78)/15,tight=lh0<26;
  const gMaxE=Math.max(...MAXE.filter(Boolean))||22;const fitFs=(w-80)*0.95/gMaxE;const fs=tight?Math.min(fitFs,30):Math.max(12,Math.min(fitFs,lh0/1.5,34)),lh=tight?fs*2:lh0;
  const sm=Math.max(10,fs*0.55);
  const runs=[];PAGES[p-1].forEach((l,i)=>{if(l.k==='a'){const last=runs[runs.length-1];if(last&&last.t==='a')last.items.push(l);else runs.push({t:'a',items:[l]});}else runs.push({t:l.k,l});});
  const body=<View>
    <View style={{margin:8,borderWidth:2.5,borderColor:c.gold,padding:12,backgroundColor:c.band}}>
      <View pointerEvents="none" style={{position:'absolute',top:1.5,left:1.5,right:1.5,bottom:1.5,borderWidth:1.5,borderStyle:'dotted',borderColor:c.gold}}/>
      <View style={{borderWidth:1,borderColor:c.gold,padding:3,backgroundColor:c.page}}>
        <View style={{borderWidth:1.5,borderColor:c.green,padding:6}}>
        {runs.map((r,i)=>{
          if(r.t==='a')return <View key={'run'+i}>{r.items.map((l,li)=><AyahLine key={li+'-'+Math.round(fs)+'-'+Math.round(w)+'-'+(fontReady?'qpc':'fallback')} l={l} fs={fs} lh={lh} sel={sel} rng={rng} onTap={onTap} c={c} aw={w-80} fontFamily={fontReady?pageFontFamily:'Hafs'} glyphMode={fontReady}/>)}</View>;
          const l=r.l;
          if(l.k==='s'){const ch=CH[l.n-1];return <View key={i} style={{height:lh,paddingVertical:2}}>
            <View style={{flex:1,borderWidth:2,borderColor:c.gold,borderRadius:14,backgroundColor:c.band,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14}}>
              <View pointerEvents="none" style={{position:'absolute',top:2,left:2,right:2,bottom:2,borderWidth:1,borderColor:c.gold,borderRadius:11,opacity:0.7}}/>
              <Text style={{color:'#F3DC8A',fontSize:sm}}>{'ترتيبها '+ch.id}</Text>
              <Text numberOfLines={1} style={ch.h?{fontFamily:'SurahHdr',fontSize:lh*0.5,lineHeight:Math.round(lh*0.75),color:'#F3DC8A',includeFontPadding:false}:{fontFamily:'Hafs',fontSize:lh*0.42,lineHeight:Math.round(lh*0.75),color:'#F3DC8A',includeFontPadding:false}}>{ch.h||('سورة '+SN(l.n))}</Text>
              <Text style={{color:'#F3DC8A',fontSize:sm}}>{ch.v+' آية'}</Text></View></View>;}
          if(l.k==='b')return <View key={i} style={{height:lh,justifyContent:'center'}}>
            <Text style={{textAlign:'center',fontFamily:'Hafs',fontSize:fs,color:c.text}}>{META.bas}</Text></View>;
          return <Line key={i+'-'+Math.round(fs)+'-'+Math.round(w)+'-'+(fontReady?'qpc':'fallback')} l={l} fs={fs} lh={lh} sel={sel} onTap={onTap} c={c} aw={w-80} p={p} fontFamily={fontReady?pageFontFamily:'Hafs'} glyphMode={fontReady}/>;})}
        </View>
      </View>
    </View>
  </View>;
  return tight?<ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:10}}>{body}</ScrollView>:<View style={{flex:1,overflow:'hidden'}}>{body}</View>;}

function Splash(){
  const {width,height}=useWindowDimensions(),a=useRef(new Animated.Value(0)).current;
  useEffect(()=>{Animated.timing(a,{toValue:1,duration:1400,useNativeDriver:false}).start();},[]);
  const sc=Math.max(width/1024,height/1536),ox=(width-1024*sc)/2,oy=(height-1536*sc)/2,bh=18*sc;
  return <View style={{flex:1,backgroundColor:'#0B3B25'}}>
    <Image source={require('./splash.jpg')} style={{position:'absolute',left:ox,top:oy,width:1024*sc,height:1536*sc}}/>
    <View style={{position:'absolute',left:ox+352*sc,top:oy+1020*sc,width:320*sc,height:bh,borderRadius:bh/2,backgroundColor:'rgba(255,255,255,0.12)',borderWidth:1,borderColor:'rgba(255,255,255,0.22)',overflow:'hidden'}}>
      <Animated.View style={{height:'100%',width:a.interpolate({inputRange:[0,1],outputRange:['0%','100%']}),backgroundColor:'#F0C95A',borderRadius:bh/2}}/></View>
  </View>;}

const FULL=new Map();PAGES.forEach(pg=>pg.forEach(l=>l.k==='a'&&l.w.forEach(([t,s,a])=>{const k=s+':'+a;if(!FULL.has(k))FULL.set(k,[]);FULL.get(k).push(t);})));
const fullTxt=k=>(FULL.get(k)||[]).join(' ');
const CL={bg:'#FAF6EA',page:'#FFFDF7',head:'#F6F1E1',band:'#1F4D36',text:'#15150F',sub:'#6E6A5C',green:'#1F4D36',gold:'#C9A227',sel:'#F3E3A6',bar:'#1F4D36'};
const ARD=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]);
const Mark=()=><View pointerEvents="none" style={{position:'absolute',left:0,right:0,top:0,bottom:0,alignItems:'center',justifyContent:'center'}}>
  <Text style={{fontSize:120,fontWeight:'bold',color:'#B8901F',opacity:0.22,transform:[{rotate:'-25deg'}]}}>Qurraa</Text></View>;
const Brand=()=><View style={{alignItems:'center',justifyContent:'center',marginTop:0}}>
  <Image source={require('./icon.png')} style={{width:72,height:72,borderRadius:16}}/>
  <Text style={{fontSize:26,fontWeight:'bold',color:'#0F5132',marginTop:4,letterSpacing:1}}>Qurraa</Text></View>;
function Band({ch,fs}){return <View style={{alignSelf:'stretch',height:90,borderRadius:16,borderWidth:2.5,borderColor:'#B8901F',backgroundColor:'#0F5132',alignItems:'center',justifyContent:'center'}}>
  {ch.h?<Text style={{fontFamily:'SurahHdr',fontSize:60,color:'#F3DC8A',includeFontPadding:false}}>{ch.h}</Text>:<Text style={{fontFamily:'Hafs',fontSize:40,color:'#F3DC8A'}}>سورة {ch.n}</Text>}</View>;}
const pfLoaded=new Set();
const loadPF=async p=>{if(!p||pfLoaded.has(p))return;try{await Font.loadAsync({['QPCPage'+p]:PAGE_FONTS[p]});pfLoaded.add(p);}catch(e){}};
const fontOf=p=>pfLoaded.has(p)?'QPCPage'+p:'Hafs';
const ayaGlyph=(s,a)=>{const e=AY.get(s+':'+a);const p=e&&e.p;if(!p)return '';const g=pfLoaded.has(p);const r=[];(PAGES[p-1]||[]).forEach(l=>{if(l.k!=='a')return;l.w.forEach(w=>{if(w[1]===s&&w[2]===a)r.push(g?(w[3]||w[0]):w[0]);});});return r.join(' ');};
const fmtText=(L,wi)=>L.map(o=>o.t+' ﴿'+o.a+'﴾ ['+CH[o.s-1].n+' '+o.a+']'+(wi&&TR[o.s+':'+o.a]?'\n'+TR[o.s+':'+o.a]:'')).join('\n\n');
function KhatmaCard({d}){
  return <View style={{width:720,backgroundColor:'#1F4D36',borderRadius:36,padding:14}}>
    <View style={{borderWidth:4,borderColor:'#D4AF37',borderRadius:28,padding:30,backgroundColor:'#FFFDF7'}}>
      <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'}}>
        <Image source={require('./icon.png')} style={{width:92,height:92,borderRadius:20}}/>
        <Text style={{fontFamily:'Hafs',fontSize:34,color:'#1F4D36'}}>{d.name||'ختمة'}</Text>
      </View>
      <Text style={{fontSize:24,color:'#6E6A5C',textAlign:'center',marginTop:16}}>{'بدأتها '+d.start+' • المدة '+d.days+' يوم'}</Text>
      <Text style={{fontSize:120,fontWeight:'700',color:'#1F4D36',textAlign:'center',marginTop:10,lineHeight:130}}>{d.pct+'%'}</Text>
      <View style={{height:22,borderRadius:11,backgroundColor:'#E7E2D2',marginTop:10,overflow:'hidden'}}><View style={{width:d.pct+'%',height:22,backgroundColor:'#1F4D36'}}/></View>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:22}}>
        <Text style={{fontSize:26,color:'#15150F'}}>{'المقروءة: '+d.done+' من 604'}</Text>
        <Text style={{fontSize:26,color:'#15150F'}}>{'المتبقي: '+d.remaining}</Text>
      </View>
      <Text style={{fontSize:24,color:'#6E6A5C',textAlign:'center',marginTop:14}}>{'الأيام المتبقية: '+d.daysLeft}</Text>
      <View style={{marginTop:22,backgroundColor:'#F3E3A6',borderRadius:18,padding:16}}>
        <Text style={{fontSize:22,color:'#15150F',textAlign:'center'}}>{'آخر ما وصلت إليه'}</Text>
        <Text style={{fontSize:26,fontWeight:'700',color:'#15150F',textAlign:'center',marginTop:6}}>{d.last}</Text>
      </View>
      <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',marginTop:26}}>
        <Text style={{fontSize:36,fontWeight:'700',color:'#1F4D36'}}>قُرّاء</Text>
      </View>
    </View></View>;}
function MultiCard({list,wi}){
  const f=list[0],la=list[list.length-1];
  const trs=list.map(o=>TR[o.s+':'+o.a]).filter(Boolean).join(' ');
  return <View style={{width:720,backgroundColor:'#FFFDF7',padding:24}}>
    <View style={{borderWidth:4,borderColor:'#B8901F',padding:14}}>
      <View style={{borderWidth:2,borderColor:'#0F5132',padding:18}}>
        <Mark/>
        {(()=>{const groups=[];list.forEach(o=>{const g=groups[groups.length-1];if(g&&g.s===o.s)g.items.push(o);else groups.push({s:o.s,items:[o]});});return groups.map((g,gi)=><View key={gi}><Band ch={CH[g.s-1]}/><Text style={{fontFamily:'Hafs',fontSize:34,lineHeight:68,color:'#1B1B18',textAlign:'center',writingDirection:'rtl',marginTop:24}}>{g.items.map((o,i)=><Text key={i} style={{fontFamily:fontOf(o.p)}}>{ayaGlyph(o.s,o.a)+' '}</Text>)}</Text></View>);})()})}
        {wi&&!!trs&&<Text style={{fontSize:20,lineHeight:30,color:'#444',textAlign:'left',marginTop:12}}>{trs}</Text>}
        <Text style={{color:'#6B6B60',fontSize:20,textAlign:'center',marginTop:14}}>{CH[f.s-1].n+' '+f.a+' - '+(CH[la.s-1].n===CH[f.s-1].n?'':CH[la.s-1].n+' ')+la.a}</Text>
        <View style={{flexDirection:'row-reverse',alignSelf:'stretch',justifyContent:'flex-start',marginTop:10}}><Brand/></View>
      </View></View></View>;}
function ShareCard({o,wi}){
  const ch=CH[o.s-1];const tr=TR[o.s+':'+o.a];
  return <View style={{width:720,backgroundColor:'#FFFDF7',padding:24}}>
    <View style={{borderWidth:4,borderColor:'#B8901F',padding:14}}>
      <View style={{borderWidth:2,borderColor:'#0F5132',padding:18}}>
        <Mark/>
        <Band ch={ch}/>
        <Text style={{fontFamily:fontOf(o.p),fontSize:34,lineHeight:68,color:'#1B1B18',textAlign:'center',writingDirection:'rtl',marginTop:24}}>{ayaGlyph(o.s,o.a)}</Text>
        {wi&&tr?<Text style={{fontSize:20,lineHeight:30,color:'#444',textAlign:'left',marginTop:12}}>{tr}</Text>:null}
        <Text style={{color:'#6B6B60',fontSize:20,textAlign:'center',marginTop:14}}>{ch.n+' · آية '+o.a}</Text>
        <View style={{flexDirection:'row-reverse',alignSelf:'stretch',justifyContent:'flex-start',marginTop:10}}><Brand/></View>
      </View></View></View>;}
function PageCard({p}){
  const cnt={};PAGES[p-1].forEach(l=>{if(l.k==='a'){const z=l.w[0][1];cnt[z]=(cnt[z]||0)+1;}});
  let sn=0,mx=0;for(const k in cnt){if(cnt[k]>mx){mx=cnt[k];sn=+k;}}if(!sn)sn=PAGES[p-1][0].n;
  const ch=CH[sn-1],jz=META.j.filter(y=>y.p<=p).length||1;
  return <View style={{width:720,backgroundColor:'#FFFDF7',paddingBottom:16}}>
    <View style={{backgroundColor:'#0F5132',padding:14,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
      <Text style={{fontFamily:'Hafs',fontSize:30,color:'#F3DC8A'}}>{'سورة '+SN(sn)}</Text>
      <Text style={{fontFamily:'Hafs',fontSize:28,color:'#F3DC8A'}}>{'الجزء '+jz}</Text>
      <Text style={{fontFamily:'Hafs',fontSize:28,color:'#F3DC8A'}}>{'الصفحة '+p}</Text></View>
    <View style={{height:1150}}><Pg p={p} w={720} h={1150} sel={null} onTap={()=>{}} c={CL}/><Mark/></View>
    <Brand/></View>;}

const WDN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const KP_LIST=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
const splitPages=t=>{const base=Math.floor(t/5),rem=t%5;return [0,1,2,3,4].map(i=>base+(i<rem?1:0));};
const daysBetween=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000);
const lastAyahOnPage=p=>{let last=null;(PAGES[p-1]||[]).forEach(l=>{if(l.k!=='a')return;l.w.forEach(w=>{if(MARK.test(w[0]))return;last={s:w[1],a:w[2]};});});return last?(CH[last.s-1].n+' - آية '+last.a):'';};
const khatmaDoneSet=(k,readLog)=>{const set=new Set();Object.entries(readLog).forEach(([day,arr])=>{if(day<k.start)return;arr.forEach(r=>{if(day===k.start&&k.createdAt&&(!r.t||r.t<k.createdAt))return;for(let i=r.from;i<=r.to;i++)set.add(i);});});return set;};
const slotOn=(sch,wd,key)=>((sch||{})[wd]||{})[key]!==false;
const lastReadPageOf=(k,readLog)=>{let best=null;Object.entries(readLog).forEach(([day,arr])=>{if(day<k.start)return;arr.forEach(r=>{if(day===k.start&&k.createdAt&&(!r.t||r.t<k.createdAt))return;const t=r.t||0;if(!best||t>best.t)best={t,page:r.to};});});return best?best.page:null;};
const lastReadAny=readLog=>{let best=null;Object.entries(readLog).forEach(([day,arr])=>arr.forEach(r=>{const t=r.t||0;if(!best||t>best.t)best={t,page:r.to};}));return best?best.page:null;};
const totalPagesRead=readLog=>{const set=new Set();Object.values(readLog).forEach(arr=>arr.forEach(r=>{for(let i=r.from;i<=r.to;i++)set.add(i);}));return set.size;};
const isOffDay=(src,day)=>{if(!src)return false;const w=new Date(day+'T00:00:00').getDay();return (src.offDays||[]).includes(w)||(src.offDates||[]).includes(day);};
const WD_NAMES=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const ageText=(b)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(b||''))return null;const d=new Date(b+'T00:00:00');if(isNaN(d))return null;const t=new Date();
  let y=t.getFullYear()-d.getFullYear();const last=new Date(t.getFullYear(),d.getMonth(),d.getDate());if(last>t){last.setFullYear(t.getFullYear()-1);y=last.getFullYear()-d.getFullYear();}
  const days=Math.floor((t-last)/86400000);return {years:y,days};};
const addDaysStr=(day,n)=>{const d=new Date(day+'T00:00:00');d.setDate(d.getDate()+n);return dstr(d);};
const qOf=v=>(v&&typeof v.q==='number')?v.q:100;
const qColor=q=>q>=75?'#1F7A4D':q>=50?'#E0B53A':q>=25?'#E27A2E':'#B3261E';
const memoPool=(memo,today)=>{const pages=memo.pages||{};const plan=memo.plan||{};
  const newPages=isOffDay(plan,today)?[]:(plan.queue||[]).filter(p=>!pages[p]).slice(0,plan.dailyNew||1);
  return {new:newPages,near:[],far:[]};};
const khatmaStats=(k,readLog,today)=>{
  const done=Math.min(604,khatmaDoneSet(k,readLog).size);const remaining=604-done;
  const elapsed=Math.max(0,daysBetween(k.start,today));const sch=k.schedule||{};
  const wdOf=off=>{const d=new Date(today+'T00:00:00');d.setDate(d.getDate()+off);return d.getDay();};
  const slotsOfDay=off=>KP_LIST.filter(([key])=>slotOn(sch,wdOf(off),key)).length;
  const todayOn={};KP_LIST.forEach(([key])=>{todayOn[key]=slotOn(sch,wdOf(0),key);});
  const todaySlots=Object.values(todayOn).filter(Boolean).length;
  let slotsLeft=0;for(let off=0;off<Math.max(1,k.days-elapsed);off++)slotsLeft+=slotsOfDay(off);
  const slotPages=slotsLeft>0?Math.max(1,Math.ceil(remaining/slotsLeft)):remaining;
  const daily=slotPages*todaySlots;
  let totalSlots=0,elapsedSlots=0;
  for(let off=-elapsed;off<k.days-elapsed;off++){const n=slotsOfDay(off);totalSlots+=n;if(off<0)elapsedSlots+=n;}
  const expected=totalSlots>0?Math.min(604,Math.ceil(604*(elapsedSlots+todaySlots)/totalSlots)):0;
  return {done,remaining,elapsed,daysLeft:Math.max(1,k.days-elapsed),daily,slotPages,todayOn,expected,behind:expected-done,pct:Math.round(done/604*100)};};
function AppInner(){
  const insets=useSafeAreaInsets();
  const [ok]=useFonts({Hafs:require('./Hafs.ttf'),SurahHdr:require('./SurahHdr.ttf')});
  useEffect(()=>{loadPF(1);},[]);
  const sysDark=useColorScheme()==='dark';
  const [themeMode,setThemeMode]=useState('system');
  useEffect(()=>{AsyncStorage.getItem('theme').then(v=>{if(v)setThemeMode(v);}).catch(()=>{});},[]);
  const dark=themeMode==='dark'||(themeMode==='system'&&sysDark);
  const {width,height}=useWindowDimensions();
  const c=dark?{bg:'#0E1310',page:'#131A15',head:'#1A241D',band:'#173A2A',text:'#F3EFE2',sub:'#A3A08F',green:'#7FD4A0',gold:'#D8B24A',sel:'#2C3D2A',bar:'#143626'}
              :CL;
  const [view,setView]=useState('m'),[page,setPage]=useState(1),[sel,setSel]=useState(null),[marks,setMarks]=useState([]),[q,setQ]=useState(''),[ready,setReady]=useState(false),[toast,setToast]=useState('');
  const [user,setUser]=useState(null);
  const [member,setMember]=useState(null),[readLog,setReadLog]=useState({});
  const [khatmas,setKhatmas]=useState([]);
  const kh=khatmas.find(k=>k.id===selKh&&k.status==='active')||khatmas.find(k=>k.status==='active')||null;
  const khatmaOn=!!kh;
  const [selDay,setSelDay]=useState(null),[kSched,setKSched]=useState({}),[selPg,setSelPg]=useState(null),[kName,setKName]=useState(''),[kDetail,setKDetail]=useState(false),[kCreating,setKCreating]=useState(false),[kEdit,setKEdit]=useState(null);
  const [selKh,setSelKh]=useState(null);
  const [kDays,setKDays]=useState(30),[kCustom,setKCustom]=useState(''),[kPray,setKPray]=useState({fajr:'before',dhuhr:'before',asr:'before',maghrib:'before',isha:'before'});
  const [lgFrom,setLgFrom]=useState(''),[lgTo,setLgTo]=useState('');
  const [recCount,setRecCount]=useState(0);
  const [goal,setGoal]=useState(5);
  useEffect(()=>{AsyncStorage.getItem('khatmas').then(v=>{if(v)setKhatmas(JSON.parse(v));}).catch(()=>{});AsyncStorage.getItem('readlog').then(v=>{if(v)setReadLog(JSON.parse(v));}).catch(()=>{});AsyncStorage.getItem('recCount').then(v=>{if(v)setRecCount(+v||0);}).catch(()=>{});AsyncStorage.getItem('goal').then(v=>{if(v)setGoal(+v||5);}).catch(()=>{});},[]);
  useEffect(()=>{if(!user){setMember(null);return;}getMembership().then(setMember).catch(()=>{});},[user]);
  const [hl,setHl]=useState(null),[wt,setWt]=useState(false),[hist,setHist]=useState([]),[minT,setMinT]=useState(false),[chrome,setChrome]=useState(true),[ph,setPh]=useState(height-300),[pw,setPw]=useState(width),[days,setDays]=useState([]),[now,setNow]=useState(Date.now());
  const [synced,setSynced]=useState(false);
  useEffect(()=>{if(!kh)return;if(khatmaStats(kh,readLog,dstr(new Date())).done>=604){saveKhatmas(khatmas.map(k=>k.id===kh.id?{...k,status:'done',endDay:dstr(new Date())}:k));note('مبروك! أتممت الختمة');}},[readLog,khatmas]);
  // عند تسجيل الدخول: نجيب بيانات السحابة وندمجها مع الجهاز
  useEffect(()=>{setSynced(false);if(!user)return;let alive=true;
    pullAll().then(cloud=>{
      if(!alive||!cloud)return;
      const nd=[...new Set([...days,...cloud.days])].sort();
      setDays(nd);AsyncStorage.setItem('days',JSON.stringify(nd)).catch(()=>{});
      const nl={...cloud.readLog};
      Object.entries(readLog).forEach(([k,arr])=>{nl[k]=[...(nl[k]||[]),...arr].filter((r,i,a)=>a.findIndex(x=>x.from===r.from&&x.to===r.to)===i);});
      setReadLog(nl);AsyncStorage.setItem('readlog',JSON.stringify(nl)).catch(()=>{});
      const nm=[...marks];cloud.marks.forEach(m=>{if(!nm.some(x=>x.page===m.page&&x.s===m.s&&x.a===m.a))nm.push(m);});
      saveMarks(nm);
      if(cloud.last&&cloud.last>1&&page<=1)setPage(cloud.last);
      const sg=cloud.settings||{};
      if(sg.goal&&goal===5){setGoal(+sg.goal);AsyncStorage.setItem('goal',''+sg.goal).catch(()=>{});}
      const mk=new Map();[...khatmas,...(cloud.khatmas||[])].forEach(k=>{const prev=mk.get(k.id);if(!prev||(prev.status==='active'&&k.status!=='active'))mk.set(k.id,k);});
      saveKhatmas([...mk.values()]);
      if((+sg.recCount||0)>recCount){setRecCount(+sg.recCount);AsyncStorage.setItem('recCount',''+sg.recCount).catch(()=>{});}
      setSynced(true);
    }).catch(e=>note('تعذّرت المزامنة: '+(e?.message||e?.code||JSON.stringify(e)||'خطأ غير معروف').slice(0,180)));
    return ()=>{alive=false};
  },[user]);
  // بعد المزامنة: أي تغيير يُرفع للسحابة بعد ثانية ونص
  useEffect(()=>{if(!user||!synced)return;
    const t=setTimeout(()=>{pushAll({days,readLog,marks,last:page,khatmas,settings:{goal,recCount}}).catch(()=>{});},1500);
    return ()=>clearTimeout(t);
  },[user,synced,days,readLog,marks,page,goal,khatmas,recCount]);
  useEffect(()=>{getCurrentUser().then(setUser);return onAuthChange(setUser);},[]);
  const [menu,setMenu]=useState(false),[fab,setFab]=useState(false),[pick,setPick]=useState(null),[pin,setPin]=useState('');
  const api=useRef({}),idle=useRef(null),daysRef=useRef([]),tp=useRef({});
  const poke=()=>setChrome(true);
  useEffect(()=>{poke();const t=setTimeout(()=>setMinT(true),1500);return()=>{clearTimeout(idle.current);clearTimeout(t);};},[]);
  useEffect(()=>{(async()=>{
    try{const p=await AsyncStorage.getItem('last');if(p)setPage(+p);const m=await AsyncStorage.getItem('marks');if(m)setMarks(JSON.parse(m));
      const w2=await AsyncStorage.getItem('wx');if(w2==='1')setWx(true);const w1=await AsyncStorage.getItem('wt');if(w1==='1')setWt(true);const h1=await AsyncStorage.getItem('hist');if(h1)setHist(JSON.parse(h1));
      const d=await AsyncStorage.getItem('days');if(d){daysRef.current=JSON.parse(d);setDays(daysRef.current);}}catch(e){}
    setReady(true);})();
    const t=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(t);},[]);
  const saveMarks=m=>{setMarks(m);AsyncStorage.setItem('marks',JSON.stringify(m)).catch(()=>{});};
  const go=(p,s)=>{p=Math.max(1,Math.min(604,p));setPage(p);setHl(s||null);setSel(null);setView('m');AsyncStorage.setItem('last',''+p).catch(()=>{});};
  const onTap=(s,a,m)=>{if(!m&&!rngPick&&!(rngStart&&!rngEnd))return;if(rngPick){setRngPick(false);setRngStart({s,a});setRngEnd(null);setSel(null);setHl({s,a});note('اضغط الآية الأخيرة');return;}if(rngStart&&!rngEnd&&!(rngStart.s===s&&rngStart.a===a)){setRngEnd({s,a});setSel(null);setHl(null);return;}setRngStart(null);setRngEnd(null);setHl({s,a});setSel({s,a});};
  const addHist=t=>{if(t.length<2)return;const h=[t,...hist.filter(x=>x!==t)].slice(0,12);setHist(h);AsyncStorage.setItem('hist',JSON.stringify(h)).catch(()=>{});};
  const toggleWt=()=>{const v=!wt;setWt(v);AsyncStorage.setItem('wt',v?'1':'0').catch(()=>{});};
  const shotRef=useRef(null),[shot,setShot]=useState(null),[wx,setWx]=useState(false);
  const [rngStart,setRngStart]=useState(null),[rngEnd,setRngEnd]=useState(null);
  const sendShot=async(sh,msg)=>{const need=sh.list?sh.list.map(x=>x.p):sh.o?[sh.o.p]:sh.p?[sh.p]:[];await Promise.all([...new Set(need)].map(loadPF));setShot(sh);await new Promise(r=>setTimeout(r,sh.p?1300:500));
    try{const uri=await captureRef(shotRef,{format:'png',quality:1,result:'tmpfile',width:sh.p?2160:1440});await RNShare.open({url:uri.startsWith('file://')?uri:'file://'+uri,type:'image/png',message:msg||undefined,failOnCancel:false});}catch(e){note('تعذّرت المشاركة: '+(e&&e.message?e.message:''));}
    setShot(null);};
  const rangeList=()=>{if(!rngStart||!rngEnd)return[];const i=AYL.findIndex(x=>x.s===rngStart.s&&x.a===rngStart.a),j=AYL.findIndex(x=>x.s===rngEnd.s&&x.a===rngEnd.a);if(i<0||j<0)return[];const lo=Math.min(i,j),hi=Math.max(i,j);return AYL.slice(lo,Math.min(hi+1,lo+100));};
  const [choice,setChoice]=useState(null);
  const choose=(title,opts)=>setChoice({title,opts});
  const trChoice=(title,fn)=>choose(title,[{l:'مع ترجمة',f:()=>{setChoice(null);fn(true);}},{l:'بدون ترجمة',f:()=>{setChoice(null);fn(false);}}]);
  const copyFlow=L=>{if(!L.length)return;trChoice('نسخ',wi=>{Clipboard.setStringAsync(fmtText(L,wi));note('تم النسخ');});};
  const shareFlow=L=>{if(!L.length)return;trChoice('مشاركة',wi=>{Share.share({message:fmtText(L,wi)+'\nقُرّاء'}).catch(()=>{});});};
  const imgFlow=L=>{if(!L.length)return;const mk=wi=>L.length===1?{o:L[0],tr:wi}:{list:L,tr:wi};
    choose('صورة',[{l:'مع النص',f:()=>{setChoice(null);trChoice('الصورة مع النص',wi=>sendShot(mk(wi),fmtText(L,wi)+'\nقُرّاء'));}},{l:'صورة فقط',f:()=>{setChoice(null);trChoice('الصورة',wi=>sendShot(mk(wi)));}}]);};
  const pageFlow=(p,cap)=>choose('مشاركة الصفحة',[{l:'صورة فقط',f:()=>{setChoice(null);sendShot({p});}},{l:'صورة مع النص',f:()=>{setChoice(null);const tx=PAGES[p-1].filter(l=>l.k==='a').map(l=>l.w.map(w=>w[0]).join(' ')).join('\n');sendShot({p},cap+'\n'+tx);}}]);
  const closeSheet=()=>{setSel(null);};
  const note=m=>{setToast(m);setTimeout(()=>setToast(''),1600);};
  const markToday=(day)=>{const t=day||dstr(new Date());if(daysRef.current.includes(t))return;daysRef.current=[...daysRef.current,t];setDays(daysRef.current);AsyncStorage.setItem('days',JSON.stringify(daysRef.current)).catch(()=>{});};
  const saveRead=()=>{const f=+lgFrom,t=+lgTo;if(!f||!t||f<1||f>604||t<1||t>604){note('أدخل أرقام صفحات صحيحة');return;}const a=Math.min(f,t),b=Math.max(f,t);const k=(lgDate||dstr(new Date())).trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||isNaN(new Date(k+'T00:00:00'))||k>dstr(new Date())){note('اكتب تاريخ صحيح لا يكون بعد اليوم');return;}if((readLog[k]||[]).some(r=>a>=r.from&&b<=r.to)){note('هذه الصفحات مسجّلة لليوم مسبقاً');return;}const next={...readLog,[k]:[...(readLog[k]||[]),{from:a,to:b,t:Date.now()}]};setReadLog(next);AsyncStorage.setItem('readlog',JSON.stringify(next)).catch(()=>{});markToday(k);setLgFrom('');setLgTo('');setLgDate(null);note('تم حفظ القراءة');setView('home');};
  const saveKhatmas=next=>{setKhatmas(next);AsyncStorage.setItem('khatmas',JSON.stringify(next)).catch(()=>{});};
  const startKhatma=v=>{if(v)setView('khatma');};
  const resetKForm=()=>{setKName('');setKDetail(false);setKDays(30);setKCustom('');setKPray({fajr:'before',dhuhr:'before',asr:'before',maghrib:'before',isha:'before'});setKSched({});};
  const startEdit=k=>{const std=[7,10,15,30].includes(k.days);setKEdit(k.id);setKName(k.name||'');setKDays(std?k.days:30);setKCustom(std?'':String(k.days));setKPray({...k.prayers});setKSched({...(k.schedule||{})});setKCreating(true);};
  const saveKhatmaForm=()=>{const d=+kCustom||kDays;if(!d||d<1||d>365){note('أدخل عدد أيام بين 1 و 365');return;}
    if(kEdit){saveKhatmas(khatmas.map(k=>k.id===kEdit?{...k,name:(kName||'').trim()||k.name,days:d,prayers:kPray,schedule:kSched}:k));note('تم حفظ التعديل');}
    else{const k={id:String(Date.now()),name:(kName||'').trim()||('ختمة '+(khatmas.filter(x=>x.status==='active').length+1)),createdAt:Date.now(),start:dstr(new Date()),days:d,prayers:kPray,schedule:kSched,status:'active'};saveKhatmas([...khatmas,k]);setSelKh(k.id);note('بدأت الختمة');}
    setKCreating(false);setKEdit(null);setKCustom('');};
  const cancelKhatma=()=>{if(!kh)return;saveKhatmas(khatmas.map(k=>k.id===kh.id?{...k,status:'cancelled',endDay:dstr(new Date())}:k));note('تم إلغاء الختمة');};
  const kst=kh?khatmaStats(kh,readLog,dstr(new Date())):null;
  // ---- المجتمعات ----
  const [canMakeCom,setCanMakeCom]=useState(false),[myComs,setMyComs]=useState([]),[discover,setDiscover]=useState([]),[pendingComs,setPendingComs]=useState([]),[reports,setReports]=useState([]);
  const [showNewCom,setShowNewCom]=useState(false),[nName,setNName]=useState(''),[nDesc,setNDesc]=useState(''),[nVis,setNVis]=useState('public');
  const [comQ,setComQ]=useState(''),[comRes,setComRes]=useState([]);
  const [selC,setSelC]=useState(null),[cRole,setCRole]=useState(null),[cGroups,setCGroups]=useState([]),[cPosts,setCPosts]=useState([]),[cReqs,setCReqs]=useState([]),[cJoin,setCJoin]=useState(null),[cEdit,setCEdit]=useState(false),[eName,setEName]=useState(''),[eDesc,setEDesc]=useState(''),[eVis,setEVis]=useState('public');
  const [selG,setSelG]=useState(null),[gPosts,setGPosts]=useState([]),[gMember,setGMember]=useState(false),[gMsgs,setGMsgs]=useState([]),[gStatus,setGStatus]=useState(null),[gReqs,setGReqs]=useState([]),[gText,setGText]=useState('');
  const [postText,setPostText]=useState(''),[gName,setGName]=useState(''),[gDesc,setGDesc]=useState('');
  const act=(fn,ok)=>fn().then(()=>note(ok)).catch(e=>note(e&&e.message?e.message:'حدث خطأ، حاول مرة ثانية'));
  const loadCom=()=>{if(!user)return;CM.canCreateCommunity().then(setCanMakeCom).catch(()=>{});CM.myCommunities().then(setMyComs).catch(()=>{});CM.listApproved().then(setDiscover).catch(()=>{});if(member&&member.role==='owner'){CM.listPending().then(setPendingComs).catch(()=>{});CM.listOpenReports().then(setReports).catch(()=>{});}};
  useEffect(()=>{if(view==='com'){loadCom();if(user)CM.listMyInvites().then(setMyInvites).catch(()=>{});}},[view,user,member]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
    if(view==='grp'){setView('comd');return true;}
    if(view==='comd'){setView('com');return true;}
    if(view==='khatma'&&(kDetail||kCreating)){setKDetail(false);setKCreating(false);setKEdit(null);return true;}
    if(view!=='home'){setView('home');return true;}
    return false;});
    return()=>sub.remove();},[view,kDetail,kCreating]);
  const refreshC=c=>{CM.myRole(c.id).then(setCRole).catch(()=>{});CM.listGroups(c.id).then(setCGroups).catch(()=>{});CM.listPosts(c.id,null).then(setCPosts).catch(()=>{});CM.myJoinStatus(c.id).then(setCJoin).catch(()=>{});CM.listRequests(c.id).then(setCReqs).catch(()=>setCReqs([]));};
  const refreshG=g=>{CM.isGroupMember(g.id).then(setGMember).catch(()=>{});CM.listGroupMessages(g.id).then(setGMsgs).catch(()=>setGMsgs([]));CM.myGroupStatus(g.id).then(setGStatus).catch(()=>{});CM.listGroupRequests(g.id).then(setGReqs).catch(()=>setGReqs([]));};
  const openCom=c=>{setSelC(c);setCRole(null);setCReqs([]);setCJoin(null);setCPosts([]);setCGroups([]);setCMembers([]);setCInvites([]);setPostText('');setGName('');setGDesc('');setCEdit(false);setView('comd');refreshC(c);refreshMembers(c);};
  const openGroup=g=>{setSelG(g);setPostText('');setView('grp');refreshG(g);};
  const cardS={backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:16,marginTop:12};
  const primaryB={backgroundColor:'#1F4D36',borderRadius:14,paddingVertical:13,alignItems:'center',marginTop:10};
  const ghostB={borderWidth:1.5,borderColor:c.gold,borderRadius:14,paddingVertical:12,alignItems:'center',marginTop:10};
  const dangerB={borderWidth:1.5,borderColor:'#B3261E',borderRadius:14,paddingVertical:12,alignItems:'center',marginTop:10};
  const inputS={borderWidth:1,borderColor:c.gold,borderRadius:14,padding:12,color:c.text,textAlign:'right',backgroundColor:c.bg||'transparent',marginTop:10};
  const [notifs,setNotifs]=useState([]);
  const [recEditing,setRecEditing]=useState(null);
  const [pubUser,setPubUser]=useState(null);
  const [reqMode,setReqMode]=useState('received');
  const [barW,setBarW]=useState(0);
  const tabX=useRef(new Animated.Value(0)).current;
  const tabOp=useRef(new Animated.Value(1)).current;
  const [reduceMotion,setReduceMotion]=useState(false);
  const [editProfile,setEditProfile]=useState(false);
  const [downloads,setDownloads]=useState([]);
  useEffect(()=>{AsyncStorage.getItem('downloads').then(v=>setDownloads(JSON.parse(v||'[]'))).catch(()=>{});},[]);
  const saveDownloads=(next)=>{setDownloads(next);AsyncStorage.setItem('downloads',JSON.stringify(next)).catch(()=>{});};
  const [firstActive,setFirstActive]=useState(null);
  useEffect(()=>{if(user)getFirstActiveDay().then(setFirstActive).catch(()=>{});},[user]);
  const vOp=useRef(new Animated.Value(1)).current;
  const pulseSc=useRef(new Animated.Value(1)).current;
  const pulseOp=useRef(new Animated.Value(0)).current;
  useEffect(()=>{AsyncStorage.getItem('reduceMotion').then(v=>setReduceMotion(v==='1')).catch(()=>{});},[]);
  useEffect(()=>{MOTION.reduce=reduceMotion;AsyncStorage.setItem('reduceMotion',reduceMotion?'1':'0').catch(()=>{});},[reduceMotion]);
  useEffect(()=>{
    if(!barW)return;
    const idx={home:0,m:1,com:3,more:4}[view];
    if(idx===undefined){Animated.timing(tabOp,{toValue:0,duration:MOTION.reduce?0:180,useNativeDriver:false}).start();return;}
    Animated.timing(tabOp,{toValue:1,duration:0,useNativeDriver:false}).start();
    // الشريط بالعربي معكوس: الرئيسية على اليمين، فنحسب الموقع من اليسار بعد عكس الترتيب
    const vis=4-idx;
    const w=[64,64,62,64,64];
    const sp=(barW-318)/5;
    let left=sp/2;for(let j=0;j<vis;j++)left+=w[j]+sp;
    Animated.timing(tabX,{toValue:left,duration:MOTION.reduce?0:260,useNativeDriver:false}).start();
  },[view,barW]);
  useEffect(()=>{if(MOTION.reduce)return;vOp.setValue(0.55);Animated.timing(vOp,{toValue:1,duration:240,useNativeDriver:true}).start();},[view]);
  useEffect(()=>{
    if(recPhase!=='rec'||MOTION.reduce){pulseSc.setValue(1);pulseOp.setValue(0);return;}
    const loop=Animated.loop(Animated.sequence([
      Animated.parallel([Animated.timing(pulseSc,{toValue:1.35,duration:1000,useNativeDriver:true}),Animated.timing(pulseOp,{toValue:0,duration:1000,useNativeDriver:true})]),
      Animated.parallel([Animated.timing(pulseSc,{toValue:1,duration:0,useNativeDriver:true}),Animated.timing(pulseOp,{toValue:0.8,duration:0,useNativeDriver:true})]),
    ]));
    loop.start();
    return()=>loop.stop();
  },[recPhase]);
  const [myPub,setMyPub]=useState([]);
  const loadMyPub=()=>{AsyncStorage.getItem('recs').then(v=>{const a=v?JSON.parse(v):[];setMyPub(a.filter(x=>x.remoteId&&x.remoteId!=='pending'));}).catch(()=>setMyPub([]));};
  useEffect(()=>{if(view==='account')loadMyPub();},[view]);
  const unpubFromAccount=async(x)=>{try{await unpublishRecording(x.remoteId,x);const v=await AsyncStorage.getItem('recs');const a=v?JSON.parse(v):[];const n=a.map(y=>y.id===x.id?{...y,remoteId:null}:y);await AsyncStorage.setItem('recs',JSON.stringify(n));loadMyPub();note('تم إلغاء النشر');}catch(e){note('تعذر إلغاء النشر، تأكد من الاتصال');}};
  const [recOpen,setRecOpen]=useState(false),[recPhase,setRecPhase]=useState('idle'),[recDur,setRecDur]=useState(0);
  const recCtrl=useRef({});
  const [myAge,setMyAge]=useState(''),[myName2,setMyName2]=useState(''),[ageInput,setAgeInput]=useState(''),[profileChecked,setProfileChecked]=useState(false);
  const [myName,setMyName]=useState(''),[nameInput,setNameInput]=useState('');
  useEffect(()=>{if(!user)return;getProfile().then(p=>{setMyName(p.username||'');setNameInput(p.username||'');setAgeInput(p.birth||'');setProfileChecked(true);}).catch(()=>{setProfileChecked(true);});},[user]);
  const saveMyProfile=async()=>{const v=nameInput.trim();const b=ageInput.trim();const at=ageText(b);if(v.length<3){note('يجب أن يكون الاسم ٣ أحرف على الأقل');return;}if(!at||at.years<5||at.years>120){note('أدخل تاريخ ميلاد صحيح (مثال: 2004-05-20)');return;}
    try{await setUsername(v,b);setMyName(v);setEditProfile(false);note('تم حفظ بياناتك');}catch(e){const m=String(e.message||e);note(m.includes('taken')?'هذا الاسم مستخدم، اختر اسماً آخر':'تعذر حفظ البيانات: '+m.slice(0,120));}};
  const [rngPick,setRngPick]=useState(false);
  const [recPrefill,setRecPrefill]=useState(null),[recPick,setRecPick]=useState(null),[allRecs,setAllRecs]=useState([]);
  useEffect(()=>{AsyncStorage.getItem('recs').then(v=>setAllRecs(v?JSON.parse(v):[])).catch(()=>{});},[view]);
  const [calOpen,setCalOpen]=useState(false);
  const REM_ID='memo-reminder';
  const scheduleMemoReminder=async(r)=>{try{await Notifications.cancelScheduledNotificationAsync(REM_ID).catch(()=>{});if(!r||!r.enabled)return true;
    const perm=await Notifications.getPermissionsAsync();let st=perm.status;if(st!=='granted'){const req=await Notifications.requestPermissionsAsync();st=req.status;}
    if(st!=='granted'){note('فعّل الإشعارات من إعدادات الجهاز');return false;}
    await Notifications.scheduleNotificationAsync({identifier:REM_ID,content:{title:'وقت الحفظ',body:'مهام حفظ اليوم بانتظارك في قُرّاء'},trigger:{type:'daily',hour:r.hour,minute:r.minute}});return true;}catch(e){note('تعذر ضبط التذكير');return false;}};
  const setReminder=async(r)=>{const ok=await scheduleMemoReminder(r);if(ok)saveMemo({...memo,plan:{...memo.plan,reminder:r}});};
  useEffect(()=>{if(Platform.OS==='android'){Notifications.setNotificationChannelAsync('default',{name:'default',importance:Notifications.AndroidImportance.DEFAULT}).catch(()=>{});}},[]);
  const [recVoicePct,setRecVoicePct]=useState(0);
  useEffect(()=>{if(user)getRecordingRatio().then(setRecVoicePct).catch(()=>{});},[user]);
  const needProfile=!!user&&profileChecked&&!myName;
  useEffect(()=>{if(view!=='m')setRecOpen(false);},[view]);
  const pickCommAvatar=async()=>{try{const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.6});if(r.canceled||!r.assets||!r.assets[0])return;const target=selC;const u=await CM.uploadCommunityAvatar(target.id,r.assets[0].uri);setSelC(x=>x&&x.id===target.id?{...x,avatar_url:u}:x);note('تم تحديث صورة المجتمع');setTimeout(loadCom,700);}catch(e){note('تعذر رفع الصورة: '+(e.message||e));}};
  const [lgDate,setLgDate]=useState(null);
  const [mOff,setMOff]=useState({offDays:[],offDates:[]});
  const [offInput,setOffInput]=useState('');
  const [memoPgOpen,setMemoPgOpen]=useState(false),[memoPgQ,setMemoPgQ]=useState('100');
  const [memo,setMemo]=useState({plan:null,pages:{},done:{},assigned:{}});
  const rem=(memo.plan&&memo.plan.reminder)||{enabled:false,hour:8,minute:0};
  const [mPlanP,setMPlanP]=useState(null);
  const [mTab,setMTab]=useState('pages'),[mEdit,setMEdit]=useState(null),[mQ,setMQ]=useState('100'),[mShowPlan,setMShowPlan]=useState(false);
  const juzRange=n=>{const list=META.j||[];const i=list.findIndex(x=>x.n===n);if(i<0)return [];const start=list[i].p;const end=i+1<list.length?list[i+1].p-1:604;const out=[];for(let p=start;p<=end;p++)out.push(p);return out;};
  const surahRange=id=>{const pg=AYL.filter(y=>y.s===id).map(y=>y.p);if(!pg.length)return [];const lo=Math.min(...pg),hi=Math.max(...pg);const out=[];for(let p=lo;p<=hi;p++)out.push(p);return out;};
  const setMemorized=(list,q)=>{const pages={...memo.pages};const qq=Math.max(0,Math.min(100,+q||0));list.forEach(p=>{const prev=pages[p]||{};pages[p]={...prev,status:'review',q:qq,learned:prev.learned||todayS,lastRev:prev.lastRev||todayS};});saveMemo({...memo,pages});note('تم تسجيل الحفظ');setMEdit(null);};
  const unmemorize=list=>{const pages={...memo.pages};list.forEach(p=>{delete pages[p];});const {[todayS]:_x,...rest}=(memo.assigned||{});saveMemo({...memo,pages,assigned:rest});note('تم إلغاء الحفظ');setMEdit(null);};
  const confirmDone=(p,kind)=>{const prev=memo.pages[p]||{};const next={...prev,learned:prev.learned||todayS,lastRev:todayS,status:'review'};const done={...memo.done,[todayS]:{...doneToday,[kind]:{...(doneToday[kind]||{}),[p]:true}}};saveMemo({...memo,pages:{...memo.pages,[p]:next},done});};
  const confirmPlan=()=>{const queue=Array.from({length:604},(_,i)=>i+1);saveMemo({...memo,plan:{queue,dailyNew:mNew,reviewRecent:0,reviewFar:0,startDay:todayS},assigned:{}});setMShowPlan(false);note('تم تأكيد الخطة');};
  const saveMemo=n=>{const m={...n,updated:Date.now()};setMemo(m);AsyncStorage.setItem('memo',JSON.stringify(m)).catch(()=>{});};
  const [mFrom,setMFrom]=useState(1),[mTo,setMTo]=useState(604),[mGoal,setMGoal]=useState('quran'),[mNew,setMNew]=useState(2),[mNear,setMNear]=useState(2),[mFar,setMFar]=useState(1),[mSurah,setMSurah]=useState(null);
  useEffect(()=>{AsyncStorage.getItem('memo').then(v=>{if(v)setMemo({plan:null,pages:{},done:{},assigned:{},...JSON.parse(v)});}).catch(()=>{});},[]);
  const todayS=dstr(new Date());
  // عند تسجيل الدخول: إذا السحابة أحدث، نأخذ نسختها
  useEffect(()=>{if(!user)return;pullMemo().then(cm=>{if(cm&&cm.theme){setThemeMode(cm.theme);AsyncStorage.setItem('theme',cm.theme).catch(()=>{});}if(cm&&(cm.updated||0)>(memo.updated||0)){setMemo(cm);AsyncStorage.setItem('memo',JSON.stringify(cm)).catch(()=>{});}}).catch(()=>{});},[user]);
  // أي تغيير في الخطة يُرفع للحساب بعد ثانية ونص
  useEffect(()=>{if(!user||!synced)return;const t=setTimeout(()=>{pushMemo(memo).catch(()=>{});},1500);return()=>clearTimeout(t);},[memo,user,synced]);
  // تثبيت قائمة مهام اليوم أول مرة يُفتح فيها اليوم، عشان ما تتغير خلال اليوم
  useEffect(()=>{if(!memo.plan)return;if(memo.assigned&&memo.assigned[todayS])return;const a=memoPool(memo,todayS);const keep=Object.fromEntries(Object.entries({...(memo.assigned||{}),[todayS]:a}).slice(-30));saveMemo({...memo,assigned:keep});},[memo.plan,view,memo.pages,memo.assigned]);
  const tasksToday=memo.assigned&&memo.assigned[todayS]?memo.assigned[todayS]:{new:[],near:[],far:[]};
  const doneToday=(memo.done&&memo.done[todayS])||{new:{},near:{},far:{}};
  const kindDone=k=>k==='new'?tasksToday.new.every(p=>doneToday.new&&doneToday.new[p]):tasksToday[k].every(p=>doneToday[k]&&doneToday[k][p]);
  const finishedTasks=['new','near','far'].filter(kindDone).length;
  const startPlan=()=>{const a=Math.max(1,Math.min(604,+mFrom||1)),b=Math.max(1,Math.min(604,+mTo||604));const lo=Math.min(a,b),hi=Math.max(a,b);const queue=[];for(let p=lo;p<=hi;p++)queue.push(p);
    const pages={};if(mGoal==='maintain')queue.forEach(p=>{pages[p]={status:'mastered',nextDue:addDaysStr(todayS,7),weight:0,learned:todayS};});
    saveMemo({plan:{goal:mGoal,from:lo,to:hi,queue:mGoal==='maintain'?[]:queue,dailyNew:mNew,reviewRecent:0,reviewFar:0,startDay:todayS},pages,done:{},assigned:{}});note('بدأت خطة الحفظ');};
  const markNewDone=p=>{const pages={...memo.pages,[p]:{status:'review',nextDue:addDaysStr(todayS,1),weight:1,learned:todayS}};const done={...memo.done,[todayS]:{...doneToday,new:{...(doneToday.new||{}),[p]:true}}};saveMemo({...memo,pages,done});};
  const rateReview=(p,kind,rating)=>{const cur=memo.pages[p]||{weight:0};let next;
    if(rating==='mastered')next={...cur,status:'mastered',nextDue:addDaysStr(todayS,14),weight:Math.max(0,(cur.weight||0)-1)};
    else if(rating==='review')next={...cur,status:'review',nextDue:addDaysStr(todayS,3),weight:(cur.weight||0)+1};
    else next={...cur,status:'review',nextDue:addDaysStr(todayS,1),weight:(cur.weight||0)+2};
    const done={...memo.done,[todayS]:{...doneToday,[kind]:{...(doneToday[kind]||{}),[p]:rating}}};saveMemo({...memo,pages:{...memo.pages,[p]:next},done});};
  const memorizedCount=Object.keys(memo.pages||{}).length;
  const memorizedToday=Object.values(memo.pages||{}).filter(x=>x.learned===todayS).length;
  const yestS=addDaysStr(todayS,-1);
  const canFreezeYesterday=!daysRef.current.includes(yestS)&&!(memo.freezes||[]).includes(yestS)&&!(memo.freezes||[]).some(d=>d>=addDaysStr(todayS,-6));
  const freezeYesterday=()=>{if(!canFreezeYesterday)return note('يُسمح بتجميد يوم واحد كل 7 أيام');saveMemo({...memo,freezes:[...(memo.freezes||[]),yestS]});note('تم تجميد أمس، شعلتك محفوظة');};
  const doneKhatmas=khatmas.filter(k=>k.status==='done'&&!(memo.shared||[]).includes(k.id));
  const [shareK,setShareK]=useState(null);
  const shareKhatma=(k,target)=>{if(!target)return note('انضم لمجتمع أولاً لتشارك الختمة');act(()=>CM.createPost(target.id,null,'أتممت ختمة «'+(k.name||'ختمة')+'» بحمد الله 🤍',authorName),'تمت المشاركة مع مجتمع '+target.name);saveMemo({...memo,shared:[...(memo.shared||[]),k.id]});setShareK(null);};
  const weekFrom=addDaysStr(todayS,-6);
  const weekStats=(()=>{const pg=new Set();Object.entries(readLog).forEach(([d,arr])=>{if(d>=weekFrom)arr.forEach(r=>{for(let i=r.from;i<=r.to;i++)pg.add(i);});});
    const lw=Object.values(memo.pages||{}).filter(x=>x.learned&&x.learned>=weekFrom);
    const avgQ=lw.length?Math.round(lw.reduce((t,x)=>t+(x.q??100),0)/lw.length):0;
    return {read:pg.size,learned:lw.length,avgQ};})();
  const renderCalendar=(dn,src)=>{const per=Math.max(1,dn||1);const rem=Array.from({length:604},(_,i)=>i+1).filter(p=>!memo.pages[p]);
    const rows=[];let cur=todayS,idx=0,guard=0;
    while(idx<rem.length&&guard<4000){if(!isOffDay(src,cur)){const sl=rem.slice(idx,idx+per);rows.push({k:rows.length,dayS:cur,first:sl[0],last:sl[sl.length-1]});idx+=per;}cur=addDaysStr(cur,1);guard++;}
    const finish=rows.length?rows[rows.length-1].dayS:null;
    const lbl=d=>new Date(d+'T00:00:00').toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    return <View style={{...cardS,marginTop:14}}>
      <BP onPress={()=>setCalOpen(!calOpen)}>
        <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{rem.length===0?'خلصت حفظ القرآن كله':'تنتهي من الحفظ في: '+lbl(finish)}</Text>
        <Text style={{color:c.sub,textAlign:'right',fontSize:12,marginTop:4}}>{'متبقي '+rem.length+' صفحة • '+rows.length+' يوم حفظ بمعدل '+per+' صفحات'}</Text>
        <Text style={{color:c.green,textAlign:'right',fontSize:12,marginTop:6,fontWeight:'700'}}>{calOpen?'إخفاء الخطة':'عرض الخطة كاملة'}</Text>
      </BP>
      {calOpen&&rows.map(r=><View key={r.dayS} style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',borderTopWidth:0.5,borderColor:c.gold,paddingVertical:8,marginTop:6}}>
        <Text style={{color:r.k===0?c.green:c.text,fontWeight:r.k===0?'700':'400',fontSize:13}}>{lbl(r.dayS)+(r.k===0?' • اليوم':'')}</Text>
        <Text style={{color:c.sub,fontSize:12,textAlign:'left'}}>{'صفحة '+r.first+(r.last!==r.first?' - '+r.last:'')}</Text>
      </View>)}
    </View>;};
  const renderOffEditor=(src,setSrc)=>{const offDays=src.offDays||[];
    return <View style={{...cardS,marginTop:14}}>
      <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>أيام بدون حفظ</Text>
      <Text style={{color:c.sub,textAlign:'right',fontSize:12,marginTop:4}}>اختر أيام الأسبوع التي لا تُحسب فيها خطة الحفظ</Text>
      <View style={{flexDirection:'row-reverse',flexWrap:'wrap',justifyContent:'space-between',marginTop:12}}>{WD_NAMES.map((n,w)=>{const on=offDays.includes(w);return <BP key={w} onPress={()=>setSrc({...src,offDays:on?offDays.filter(x=>x!==w):[...offDays,w].sort()})} style={{width:'23%',marginBottom:8,paddingVertical:10,borderRadius:14,borderWidth:1.5,borderColor:c.gold,backgroundColor:on?'#1F4D36':'transparent',alignItems:'center',justifyContent:'center'}}><Text style={{color:on?'#FFFFFF':c.text,fontSize:12}}>{n}</Text></BP>;})}</View>
    </View>;};

  const renderEditor=()=><View style={{...cardS,marginTop:12}}>
    <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{'تسجيل حفظ: '+mEdit.label}</Text>
    <Text style={{color:c.sub,textAlign:'right',marginTop:6,fontSize:12}}>جودة الحفظ من 100</Text>
    <TextInput value={mQ} onChangeText={setMQ} keyboardType="number-pad" style={inputS}/>
    <View style={{flexDirection:'row-reverse',marginTop:6}}>
      <BP onPress={()=>setMEdit(null)} style={{...ghostB,flex:1,marginLeft:6}}><Text style={{color:c.text}}>إلغاء</Text></BP>
      <BP onPress={()=>setMemorized(mEdit.list,mQ)} style={{...primaryB,flex:1,marginRight:6}}><Text style={{color:'#FFFFFF'}}>حفظ</Text></BP>
                {mEdit.list.some(p=>memo.pages[p])&&<BP onPress={()=>unmemorize(mEdit.list)} style={{...dangerB,flex:1,marginRight:6}}><Text style={{color:'#B3261E'}}>إلغاء الحفظ</Text></BP>}
    </View>
  </View>;
  const avgQ=list=>{const got=list.filter(p=>memo.pages[p]);if(!got.length)return null;return Math.round(got.reduce((a,p)=>a+qOf(memo.pages[p]),0)/got.length);};

  const addMemorized=(f,t)=>{const a2=Math.max(1,Math.min(604,+f||1)),b2=Math.max(1,Math.min(604,+t||1));const lo=Math.min(a2,b2),hi=Math.max(a2,b2);const pages={...memo.pages};for(let p=lo;p<=hi;p++){if(!pages[p])pages[p]={status:'mastered',nextDue:addDaysStr(todayS,7),weight:0,learned:todayS};}
    saveMemo({...memo,plan:memo.plan||{goal:'maintain',from:lo,to:hi,queue:[],dailyNew:mNew,reviewRecent:0,reviewFar:0,startDay:todayS},pages,assigned:{}});note('أُضيف المحفوظ');};

  const [showNewGroup,setShowNewGroup]=useState(false);
  const [comTab,setComTab]=useState('search'),[searchMode,setSearchMode]=useState('name');
  const avatarOf=n=>(String(n||'?').trim().charAt(0)||'؟');
  const [cMembers,setCMembers]=useState([]),[cInvites,setCInvites]=useState([]),[myInvites,setMyInvites]=useState([]),[invEmail,setInvEmail]=useState(''),[joinCode,setJoinCode]=useState(''),[invDays,setInvDays]=useState(7),[invMax,setInvMax]=useState(1);
  const refreshMembers=c=>{CM.listMembers(c.id).then(setCMembers).catch(()=>setCMembers([]));CM.listInvites(c.id).then(setCInvites).catch(()=>setCInvites([]));};
  useEffect(()=>{if(view==='more'&&user)CM.listNotifications().then(setNotifs).catch(()=>{});},[view,user]);
  const markRead=n=>{if(n.read)return;CM.markNotificationRead(n.id).then(()=>setNotifs(prev=>prev.map(x=>x.id===n.id?{...x,read:true}:x))).catch(()=>{});};
  const [openPost,setOpenPost]=useState(null),[cmts,setCmts]=useState({}),[cmtText,setCmtText]=useState({});
  const authorName=(user&&(user.user_metadata?.full_name||user.email))||'عضو';
  const loadComments=pid=>{CM.listComments(pid).then(list=>setCmts(prev=>({...prev,[pid]:list}))).catch(()=>{});};
  const toggleComments=pid=>{if(openPost===pid){setOpenPost(null);return;}setOpenPost(pid);loadComments(pid);};
  const renderPost=(p,refresh)=>{const open=openPost===p.id;return <View key={p.id} style={cardS}>
    <Text style={{color:c.sub,fontSize:12,textAlign:'right'}}>{(p.author_name||'عضو')+' • '+String(p.created_at||'').slice(0,10)}</Text>
    <Text style={{color:c.text,textAlign:'right',lineHeight:22,marginTop:6}}>{p.body}</Text>
    <View style={{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:10}}>
      <BP onPress={()=>toggleComments(p.id)}><Text style={{color:c.green,fontSize:13,fontWeight:'700'}}>{open?'إخفاء الردود':'الردود'}</Text></BP>
      <BP onPress={()=>act(()=>CM.reportPost(p.id,'محتوى مخالف'),'تم إرسال البلاغ')}><Text style={{color:c.sub,fontSize:13}}>إبلاغ</Text></BP>
      {(p.author_id===user?.id||cRole==='manager'||cRole==='admin'||(member&&member.role==='owner'))&&<BP onPress={()=>{act(()=>CM.deletePost(p.id),'تم حذف المنشور');setTimeout(refresh,600);}}><Text style={{color:'#B3261E',fontSize:13}}>حذف</Text></BP>}
    </View>
    {open&&<View style={{marginTop:10,borderTopWidth:1,borderColor:c.gold,paddingTop:10}}>
      {(cmts[p.id]||[]).map(m=><View key={m.id} style={{marginTop:8}}><Text style={{color:c.sub,fontSize:12,textAlign:'right'}}>{(m.author_name||'عضو')}</Text><Text style={{color:c.text,textAlign:'right',marginTop:2}}>{m.body}</Text></View>)}
      <View style={{flexDirection:'row-reverse',marginTop:10}}>
        <TextInput value={cmtText[p.id]||''} onChangeText={t=>setCmtText({...cmtText,[p.id]:t})} placeholder="اكتب ردك" placeholderTextColor={c.sub} style={{...inputS,flex:1,marginTop:0}}/>
        <BP onPress={()=>{const t=(cmtText[p.id]||'').trim();if(!t)return;act(()=>CM.addComment(p.id,t,authorName),'تم الرد');setCmtText({...cmtText,[p.id]:''});setTimeout(()=>loadComments(p.id),600);}} style={{marginRight:8,backgroundColor:'#1F4D36',borderRadius:14,paddingHorizontal:14,justifyContent:'center'}}><Text style={{color:'#FFFFFF'}}>رد</Text></BP>
      </View>
    </View>}
  </View>;};
  const chipS=on=>({paddingVertical:8,paddingHorizontal:14,borderRadius:12,borderWidth:1.5,borderColor:c.gold,backgroundColor:on?'#1F4D36':'transparent',marginLeft:8});


  const toggleSlot=(sch,setSch,wd,key)=>{const cur=(sch||{})[wd]||{};const on=cur[key]!==false;setSch({...(sch||{}),[wd]:{...cur,[key]:!on}});};
  const setKhSched=next=>saveKhatmas(khatmas.map(k=>k.id===kh.id?{...k,schedule:next}:k));
  const updateKh=patch=>saveKhatmas(khatmas.map(k=>k.id===kh.id?{...k,...patch}:k));
  const pageRangeText=p=>{const seen=[];(PAGES[p-1]||[]).forEach(l=>{if(l.k!=='a')return;l.w.forEach(w=>{if(MARK.test(w[0]))return;const key=w[1]+':'+w[2];if(!seen.includes(key))seen.push(key);});});if(!seen.length)return '';const f=seen[0].split(':').map(Number),la=seen[seen.length-1].split(':').map(Number);const a=CH[f[0]-1].n+' '+f[1],b=CH[la[0]-1].n+' '+la[1];return a===b?a:a+' - '+b;};
  const khReadSet=kh?khatmaDoneSet(kh,readLog):new Set();
  const renderPages=()=><View style={{marginTop:22}}>
    <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right'}}>{'صفحات الختمة: '+khReadSet.size+' من 604'}</Text>
    <View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:8}}>
      {Array.from({length:604},(_,i)=>i+1).map(p=>{const read=khReadSet.has(p);return <BP key={p} onPress={()=>setSelPg(p)} style={{width:'14.28%',alignItems:'center',paddingVertical:4}}>
        <View style={{width:32,height:32,borderRadius:16,borderWidth:read?0:1.5,borderColor:'#9AA09A',backgroundColor:read?c.green:'transparent',alignItems:'center',justifyContent:'center'}}>
          {read?<Ionicons name="checkmark" size={18} color="#FFFFFF"/>:<Text style={{color:'#9AA09A',fontSize:12}}>{p}</Text>}
        </View></BP>;})}
    </View>
    {selPg&&<View style={{marginTop:12,backgroundColor:c.head,borderRadius:14,borderWidth:1,borderColor:c.gold,padding:12}}>
      <Text style={{color:c.text,textAlign:'right',fontWeight:'700'}}>{'صفحة '+selPg+(khReadSet.has(selPg)?' • مقروءة':' • لم تُقرأ بعد')}</Text>
      <Text style={{color:c.sub,textAlign:'right',marginTop:6}}>{pageRangeText(selPg)}</Text>
      <BP onPress={()=>setSelPg(null)} style={{marginTop:8}}><Text style={{color:c.green,textAlign:'right'}}>إغلاق</Text></BP>
    </View>}
  </View>;
  const renderGrid=(sch,setSch)=><View style={{marginTop:18,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:10}}>
    <Text style={{color:c.text,fontWeight:'700',textAlign:'right',marginBottom:8}}>أيام القراءة (اضغط لتغيير)</Text>
    <View style={{flexDirection:'row-reverse'}}><View style={{width:62}}/>{KP_LIST.map(([k,n])=><Text key={k} style={{flex:1,textAlign:'center',color:c.sub,fontSize:11}}>{n}</Text>)}</View>
    {WDN.map((w,wd)=><View key={wd} style={{flexDirection:'row-reverse',alignItems:'center',marginTop:6}}>
      <Text style={{width:62,color:c.text,fontSize:13,textAlign:'right'}}>{w}</Text>
      {KP_LIST.map(([k])=>{const on=((sch||{})[wd]||{})[k]!==false;return <BP key={k} onPress={()=>toggleSlot(sch,setSch,wd,k)} style={{flex:1,alignItems:'center'}}><View style={{width:26,height:26,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:on?c.green:c.band}}><Text style={{color:on?'#FFFFFF':c.sub,fontSize:13}}>{on?'✓':'–'}</Text></View></BP>;})}
    </View>)}
  </View>;
  const todayLog=readLog[dstr(new Date())]||[];
  const recPct=Math.min(100,Math.round(recCount/Math.max(1,AYL.length)*100));
  const todayPagesSet=new Set();todayLog.forEach(x=>{for(let i=x.from;i<=x.to;i++)todayPagesSet.add(i);});
  const todayPages=todayPagesSet.size;
  const goalPct=Math.min(100,Math.round(todayPages/Math.max(1,goal)*100));
  const changeGoal=n=>{const v=Math.max(1,Math.min(100,n));setGoal(v);AsyncStorage.setItem('goal',''+v).catch(()=>{});};
  const premium=!!member&&(member.plan==='premium'||member.role==='owner'||member.early===true);
  // دقيقة على الصفحة (والتطبيق مفتوح) = تُحسب الصفحة مقروءة، ويزيد الستريك
  const autoRecord=p=>{const k=dstr(new Date());setReadLog(prev=>{const arr=prev[k]||[];if(arr.some(r=>p>=r.from&&p<=r.to))return prev;const next={...prev,[k]:[...arr,{from:p,to:p,t:Date.now()}]};AsyncStorage.setItem('readlog',JSON.stringify(next)).catch(()=>{});return next;});};
  useEffect(()=>{if(view!=='m')return;const p=page;const t=setTimeout(()=>{if(AppState.currentState==='active'){markToday();autoRecord(p);}},60000);return()=>clearTimeout(t);},[page,view]);
  const S=useMemo(()=>stats([...days,...(memo.freezes||[])],now),[days,now,memo.freezes]);
  const today=S.set.has(dstr(new Date(now)));
  const endDay=new Date(now);endDay.setHours(24,0,0,0);
  const hourLeft=!today&&S.cur>0&&(endDay-now)/36e5<=1;
  useEffect(()=>{(async()=>{try{await Notifications.cancelAllScheduledNotificationsAsync();
    if(today||S.cur===0)return;const t=new Date();t.setHours(23,0,0,0);if(t<=new Date())return;
    const p=await Notifications.requestPermissionsAsync();if(!p.granted)return;
    await Notifications.scheduleNotificationAsync({content:{title:'قُرّاء',body:'باقي ساعة على نهاية اليوم. افتح المصحف قبل أن تنطفئ شعلتك'},trigger:{type:'date',date:t}});}catch(e){}})();},[today,S.cur]);
  const x=useRef(new Animated.Value(0)).current;
  api.current={page,go,w:pw};
  useEffect(()=>{x.setValue(0);},[pw,ph]);
  const fin=(to,d)=>{const a=api.current;Animated.timing(x,{toValue:to,duration:200,useNativeDriver:true}).start(()=>{a.go(a.page+d);requestAnimationFrame(()=>x.setValue(0));});};
  const backTo=()=>Animated.spring(x,{toValue:0,useNativeDriver:true}).start();
  const pan=useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture:(e,g)=>Math.abs(g.dx)>8&&Math.abs(g.dx)>Math.abs(g.dy)*1.2,
    onPanResponderTerminationRequest:()=>false,
    onPanResponderMove:(e,g)=>{const a=api.current;x.setValue((g.dx>0&&a.page>=604)||(g.dx<0&&a.page<=1)?g.dx*0.25:g.dx);},
    onPanResponderRelease:(e,g)=>{const a=api.current,W=a.w;
      if((g.dx>W*0.18||g.vx>0.4)&&g.dx>0&&a.page<604)fin(W,1);
      else if((g.dx<-W*0.18||g.vx<-0.4)&&g.dx<0&&a.page>1)fin(-W,-1);
      else backTo();},
    onPanResponderTerminate:()=>backTo()})).current;
  const cnt={};PAGES[page-1].forEach(l=>{if(l.k==='a'){const z=l.w[0][1];cnt[z]=(cnt[z]||0)+1;}});
  let sn=0,mx=0;for(const k in cnt){if(cnt[k]>mx){mx=cnt[k];sn=+k;}}if(!sn)sn=PAGES[page-1][0].n;
  const cj=META.j.filter(y=>y.p<=page).length||1;
  const pm=marks.find(m=>m.page===page&&!m.a);
  const togglePage=()=>{saveMarks(pm?marks.filter(m=>m!==pm):[...marks,{page,t:'سورة '+CH[sn-1].n,time:Date.now()}]);note(pm?'أُزيلت العلامة':'أُضيفت العلامة');};
  const res=useMemo(()=>{const n=norm(q.trim());if(n.length<2)return[];const r=[];for(const o of AYL){if(norm(o.t).includes(n)){r.push(o);if(r.length>=50)break;}}return r;},[q]);
  if(!ok||!ready||!minT)return <Splash/>;
  const o=sel&&AY.get(sel.s+':'+sel.a),key=sel&&sel.s+':'+sel.a;
  const txt=o&&o.t+' ﴿'+o.a+'﴾ ['+CH[o.s-1].n+' '+o.a+']'+(wt&&TR[key]?'\n'+TR[key]:'');
  const mush=view==='m'||view==='s'||view==='b';
  const show=true;
  const flame=today?'#FF7A00':S.cur>0?'#FF9A3D':'#9AA09A';
  const KP=Math.min(100,Math.round(page/604*100));
  const Chip=({l,f,fam})=><BP onPress={f} style={{flexDirection:'row-reverse',alignItems:'center',backgroundColor:c.head,borderRadius:16,borderWidth:0.5,borderColor:c.gold,paddingVertical:7,paddingHorizontal:12}}>
    <Text style={{color:c.green,fontSize:fam?17:14,fontFamily:fam,marginLeft:4}}>{l}</Text><Ionicons name="chevron-down" size={14} color={c.green}/></BP>;
  const Tab=({k,l,ic,v})=>{const on=(v||k)===view||(k==='m'&&mush);
    return <BP onPress={()=>setView(v||k)} style={{alignItems:'center',width:64,paddingVertical:4,borderRadius:16,borderWidth:1.5,borderColor:'transparent',backgroundColor:'transparent'}}>
    <Ionicons name={ic} size={22} color={on?c.green:c.sub}/><Text style={{fontSize:11,color:on?c.green:c.sub}}>{l}</Text></BP>;};
  const Item=({ic,t,sub,f})=><BP onPress={()=>{setMenu(false);f();}} style={{flexDirection:'row-reverse',alignItems:'center',paddingVertical:10}}>
    <View style={{width:42,height:42,borderRadius:21,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name={ic} size={20} color="#F3DC8A"/></View>
    <View style={{flex:1,marginHorizontal:10}}><Text style={{color:c.text,fontSize:16,textAlign:'right'}}>{t}</Text><Text style={{color:c.sub,fontSize:12,textAlign:'right'}}>{sub}</Text></View>
    <Ionicons name="chevron-back" size={18} color={c.sub}/></BP>;
  const Btn=({l,f,ic})=><BP onPress={f} style={{flexDirection:'row-reverse',alignItems:'center',paddingVertical:8,paddingHorizontal:14,marginVertical:4,marginHorizontal:4,borderWidth:1.5,borderColor:c.gold,borderRadius:16,backgroundColor:c.head}}>{ic?<Ionicons name={ic} size={16} color={c.green} style={{marginLeft:6}}/>:null}<Text style={{color:c.green,fontSize:14}}>{l}</Text></BP>;
  const Opt=({ic,t,f})=><BP onPress={f} style={{flexDirection:'row-reverse',alignItems:'center',paddingVertical:6,paddingHorizontal:8}}>
    <View style={{width:58,height:58,borderRadius:29,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name={ic} size={28} color="#F3DC8A"/></View>
    <Text style={{color:c.text,fontSize:17,marginHorizontal:12}}>{t}</Text></BP>;
  const Streak=()=>{const d=new Date(now),y=d.getFullYear(),m=d.getMonth(),off=(new Date(y,m,1).getDay()+1)%7,n=new Date(y,m+1,0).getDate();
    const cells=[...Array(off).fill(null),...Array.from({length:n},(_,i)=>i+1)];while(cells.length%7)cells.push(null);
    const rows=[];for(let i=0;i<cells.length;i+=7)rows.push(cells.slice(i,i+7));
    const Row=({a,b})=><View style={{flexDirection:'row-reverse',justifyContent:'space-between',paddingVertical:8,borderBottomWidth:0.5,borderColor:c.sub}}><Text style={{color:c.text,fontSize:16}}>{a}</Text><Text style={{color:c.green,fontSize:16}}>{b}</Text></View>;
    return <ScrollView contentContainerStyle={{padding:16,paddingBottom:40}}>
      <View style={{alignItems:'center',marginBottom:12}}><Ionicons name="flame" size={64} color={flame}/><Text style={{color:c.text,fontSize:34,fontWeight:'bold'}}>{S.cur}</Text>
        <Text style={{color:c.sub}}>{today?'أحسنت، قرأت اليوم':S.cur>0?'اقرأ اليوم لتحافظ على الشعلة':'ابدأ اليوم سلسلة جديدة'}</Text></View>
      <Row a="السلسلة الحالية" b={S.cur+' يوم'}/><Row a="أطول سلسلة" b={S.best+' يوم'}/><Row a="إجمالي أيام القراءة" b={S.total+' يوم'}/>
      <Text style={{color:c.text,textAlign:'center',marginTop:14,fontSize:16}}>{MONTHS[m]} {y}</Text>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:8}}>{WD.map(w=><Text key={w} style={{width:'14%',textAlign:'center',color:c.sub,fontSize:11}}>{w}</Text>)}</View>
      {rows.map((r,i)=><View key={i} style={{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:6}}>{r.map((v,j)=>{const mk=v&&S.set.has(y+'-'+pad2(m+1)+'-'+pad2(v));
        return <BP key={j} onPress={()=>v&&setSelDay(y+'-'+pad2(m+1)+'-'+pad2(v))} style={{width:'14%',alignItems:'center'}}>{v?<View style={{width:30,height:30,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:mk?'#FF7A00':'transparent'}}><Text style={{color:mk?'#fff':c.text}}>{v}</Text></View>:null}</BP>;})}</View>)}
      {selDay&&<View style={{marginTop:14,backgroundColor:c.head,borderRadius:14,borderWidth:1,borderColor:c.gold,padding:12}}>
        <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{'قرأت يوم '+selDay}</Text>
        {(readLog[selDay]||[]).length===0?<Text style={{color:c.sub,textAlign:'right',marginTop:6}}>لا توجد قراءة مسجّلة هذا اليوم</Text>:(readLog[selDay]||[]).map((r,i)=><Text key={i} style={{color:c.sub,textAlign:'right',marginTop:6}}>{r.from===r.to?'صفحة '+r.from:'من صفحة '+r.from+' إلى '+r.to}</Text>)}
        <BP onPress={()=>setSelDay(null)} style={{marginTop:8}}><Text style={{color:c.green,textAlign:'right'}}>إغلاق</Text></BP>
      </View>}
    </ScrollView>;};
  return <Animated.View onTouchStart={e=>{const t=e.nativeEvent;tp.current={x:t.pageX,y:t.pageY,t:Date.now()};}} onTouchEnd={e=>{const t=e.nativeEvent,z=tp.current;if(z.t&&Math.abs(t.pageX-z.x)<12&&Math.abs(t.pageY-z.y)<12&&Date.now()-z.t<400)poke();}} style={[L,{flex:1,backgroundColor:c.bg,paddingTop:StatusBar.currentHeight||30},{opacity:vOp}]}>
    <StatusBar barStyle="light-content"/>
    <View pointerEvents={show?'auto':'none'} style={{opacity:show?1:0,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,paddingVertical:12,backgroundColor:c.bar}}>
      <View style={{width:28}}/>
      <Text style={{color:'#E8C766',fontSize:22,fontFamily:'Hafs'}}>{view==='m'?'المصحف':NAMES[view]}</Text>
      <BP onPress={()=>setView('streak')} hitSlop={10} style={{flexDirection:'row',alignItems:'center',minWidth:28}}>
        {hourLeft&&<Ionicons name="time" size={18} color="#fff" style={{marginRight:2}}/>}
        <CountUp value={S.cur} style={{color:'#fff',fontSize:16,marginRight:2}}/><Ionicons name="flame" size={26} color={flame}/></BP>
    </View>
    {view==='m'&&<View style={{flexDirection:'row-reverse',justifyContent:'space-around',padding:8,backgroundColor:c.page,borderBottomWidth:0.5,borderColor:c.gold}}>
      <Chip l={'الصفحة '+page} f={()=>{setPin('');setPick('page');}}/><Chip fam={CH[sn-1].h?'SurahHdr':'Hafs'} l={CH[sn-1].h||('سورة '+SN(sn))} f={()=>setPick('surah')}/><Chip l={'الجزء '+cj} f={()=>setPick('juz')}/>
      <BP onPress={()=>setMenu(true)} hitSlop={8} style={{padding:4}}><Ionicons name="menu" size={28} color={c.green}/></BP>
    </View>}
    <View style={{flex:1,overflow:'hidden'}} onLayout={e=>{setPh(e.nativeEvent.layout.height);setPw(e.nativeEvent.layout.width);}} {...(view==='m'?pan.panHandlers:{})}>
      {view==='m'&&<Animated.View key={Math.round(pw)+'-'+Math.round(ph)} style={{flex:1,transform:[{translateX:x}]}}>
        {[page+1,page,page-1].filter(p=>p>=1&&p<=604).map(p=><View key={p+'-'+Math.round(pw)} style={{position:'absolute',top:0,bottom:0,width:pw,left:(page-p)*pw}}>
          <Pg p={p} w={pw} h={ph} sel={hl&&AY.get(hl.s+':'+hl.a).p===p?hl:null} rng={new Set(rngStart&&rngEnd?rangeList().map(x=>x.s+':'+x.a):[])} onTap={onTap} c={c}/></View>)}
      </Animated.View>}
      {view==='s'&&<View style={{flex:1}}>
        <TextInput value={q} onChangeText={setQ} placeholder="ابحث بكلمة أو عبارة" placeholderTextColor={c.sub} style={{margin:12,padding:10,borderWidth:1,borderColor:c.gold,borderRadius:10,color:c.text,textAlign:'right',fontSize:16}}/>
        {q.trim().length<2&&<View>{hist.length>0&&<View style={{flexDirection:'row-reverse',justifyContent:'space-between',paddingHorizontal:14,paddingBottom:6}}><Text style={{color:c.sub}}>سجل البحث</Text><BP onPress={()=>{setHist([]);AsyncStorage.removeItem('hist').catch(()=>{});}}><Text style={{color:c.green}}>مسح</Text></BP></View>}
          {hist.map(x=><BP key={x} onPress={()=>setQ(x)} style={{flexDirection:'row-reverse',alignItems:'center',padding:12,borderBottomWidth:0.5,borderColor:c.sub}}><Ionicons name="time-outline" size={18} color={c.sub}/><Text style={{color:c.text,fontSize:16,marginHorizontal:8}}>{x}</Text></BP>)}</View>}
        <FlatList data={res} keyExtractor={y=>y.s+':'+y.a} ListEmptyComponent={q.trim().length>1?<Text style={{color:c.sub,textAlign:'center',margin:20}}>لا توجد نتائج</Text>:null}
          renderItem={({item})=><BP onPress={()=>{addHist(q.trim());go(item.p,{s:item.s,a:item.a});}} style={{padding:12,borderBottomWidth:0.5,borderColor:c.sub}}>
            <Text style={{fontFamily:'Hafs',fontSize:20,color:c.text,textAlign:'right'}} numberOfLines={2}>{item.t}</Text>
            <Text style={{color:c.sub,textAlign:'right'}}>{CH[item.s-1].n} · آية {item.a} · صفحة {item.p}</Text></BP>}/></View>}
      {view==='b'&&<FlatList data={marks} keyExtractor={y=>''+y.time} ListEmptyComponent={<Text style={{color:c.sub,textAlign:'center',margin:20}}>لا توجد علامات بعد</Text>}
        renderItem={({item})=><BP onPress={()=>go(item.page,item.a?{s:item.s,a:item.a}:null)} onLongPress={()=>{saveMarks(marks.filter(m=>m!==item));note('حُذفت العلامة');}} style={{padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
          <Text style={{color:c.text,fontSize:16,textAlign:'right'}}>{item.t}{item.a?' · آية '+item.a:''} · صفحة {item.page}</Text></BP>}/>}
      {view==='streak'&&<Streak/>}
      {view==='home'&&<FadeIn><ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
        {/* رأس الصفحة */}
        <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:4}}>
          <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
            <Image source={require('./icon.png')} style={{width:46,height:46,borderRadius:12}}/>
            <View style={{marginRight:10}}>
              <Text style={{color:c.text,fontSize:20,fontWeight:'700',textAlign:'right'}}>قُرّاء</Text>
              <BP onPress={()=>setView(user?'account':'home')}><Text style={{color:c.sub,fontSize:13,textAlign:'right'}}>{user?('أهلاً بك، '+(user.user_metadata?.full_name||'').split(' ')[0]):'أهلاً بك في قُرّاء'}</Text></BP>
            </View>
          </View>
          {user&&<BP onPress={()=>setView('notifs')} style={{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="notifications-outline" size={20} color={c.green}/>
            {notifs.some(n=>!n.read)&&<View style={{position:'absolute',top:9,right:10,width:8,height:8,borderRadius:4,backgroundColor:'#B3261E'}}/>}
          </BP>}
        </View>

        {/* رحلتك مع القرآن */}
        <View style={{marginTop:18,backgroundColor:'#1F4D36',borderRadius:24,borderWidth:1,borderColor:c.gold,padding:20}}>
          <Text style={{color:'#F3DC8A',fontSize:18,fontWeight:'700',textAlign:'right'}}>رحلتك مع القرآن</Text>
          <Text style={{color:'#E9E4D0',fontSize:14,textAlign:'right',marginTop:10}}>{'آخر صفحة وصلت إليها'}</Text>
          <Text style={{color:'#FFFFFF',fontSize:26,fontWeight:'700',textAlign:'right',marginTop:2}}>{'صفحة '+(lastReadAny(readLog)||page)}</Text>
          <Text style={{color:'#E9E4D0',fontSize:14,textAlign:'right',marginTop:4}}>{pageRangeText(lastReadAny(readLog)||page)}</Text>
          <BP onPress={()=>go(lastReadAny(readLog)||page)} style={{marginTop:16,backgroundColor:'#F3DC8A',borderRadius:16,paddingVertical:13,alignItems:'center'}}><Text style={{color:'#1B1B18',fontSize:16,fontWeight:'700'}}>متابعة القراءة</Text></BP>
        </View>

        {/* وردك اليومي */}
        <View style={{marginTop:14,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:18}}>
          <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
            <Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>وردك اليومي</Text>
            <BP onPress={()=>setView('log')}><Text style={{color:c.green,fontSize:13,fontWeight:'700'}}>تعديل</Text></BP>
          </View>
          <Text style={{color:c.sub,textAlign:'right',marginTop:8}}>{'أنجزت '+todayPages+' من '+goal+' صفحات'}</Text>
          <View style={{height:10,borderRadius:5,backgroundColor:c.gold+'66',marginTop:10,overflow:'hidden'}}><AnimBar pct={goalPct} color={c.green} h={10}/></View>
          <BP onPress={()=>go(lastReadAny(readLog)||page)} style={{marginTop:14,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>{todayPages>0?'أكمل الورد':'ابدأ الورد'}</Text></BP>
          <BP onPress={()=>setView('log')} style={{marginTop:10,alignItems:'center',paddingVertical:6}}><Text style={{color:c.sub,fontSize:13}}>تسجيل قراءة يدوياً</Text></BP>
        </View>

        {/* ختمتي */}
        <View style={{marginTop:14,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:18}}>
          <Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>ختمتي</Text>
          {!kh?<>
            <Text style={{color:c.sub,textAlign:'right',marginTop:8,lineHeight:22}}>لم تبدأ ختمة بعد</Text>
            <BP onPress={()=>{resetKForm();setKCreating(true);setView('khatma');}} style={{marginTop:12,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>ابدأ ختمتك</Text></BP>{khatmas.length>0&&<BP onPress={()=>{setKDetail(false);setKCreating(false);setView('khatma');}} style={{marginTop:10,borderWidth:1.5,borderColor:c.gold,borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>عرض ختماتي</Text></BP>}
          </>:<>
            <Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right',marginTop:8}}>{(kh.name||'ختمة')+' • '+kst.pct+'%'}</Text>
            <View style={{height:10,borderRadius:5,backgroundColor:c.gold+'66',marginTop:10,overflow:'hidden'}}><View style={{width:kst.pct+'%',height:10,backgroundColor:c.green}}/></View>
            <Text style={{color:c.sub,textAlign:'right',marginTop:10,fontSize:13}}>{'الوقت المتوقع للإتمام: '+(kst.daily>0?Math.ceil(kst.remaining/Math.max(1,kst.daily))+' يوم':'—')}</Text>
            <BP onPress={()=>{setSelKh(kh.id);setKDetail(true);setKCreating(false);setView('khatma');}} style={{marginTop:12,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>متابعة الختمة</Text></BP>
          </>}
          {khatmas.length>0&&<Text style={{color:c.sub,textAlign:'right',marginTop:12,fontSize:12}}>{'آخر ختمتين: '+[...khatmas].sort((x,y)=>(y.createdAt||0)-(x.createdAt||0)).slice(0,2).map(k=>k.name||'ختمة').join('، ')}</Text>}
        </View>

        {/* الحفظ والمراجعة */}
        <View style={{marginTop:22,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:18}}>
          <Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>الحفظ</Text>
          {memo.plan?<>
            <Text style={{color:c.sub,textAlign:'right',marginTop:8}}>{'محفوظ: '+memorizedCount+' صفحة'}</Text>
            <Text style={{color:c.sub,textAlign:'right',marginTop:4}}>{'حفظت اليوم: '+memorizedToday+' من '+(memo.plan.dailyNew||1)}</Text>
          </>:<Text style={{color:c.sub,textAlign:'right',marginTop:8,lineHeight:22}}>لم تُحدد خطة حفظ بعد</Text>}
          <BP onPress={()=>setView('memo')} style={{marginTop:14,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>{memo.plan?'افتح الحفظ':'ابدأ الحفظ'}</Text></BP>
        </View>

        {/* تقرير الأسبوع */}
        <View style={{marginTop:22,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:18}}>
          <Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>تقرير هذا الأسبوع</Text>
          <View style={{flexDirection:'row-reverse',flexWrap:'wrap',justifyContent:'space-between',marginTop:12}}>
            {[[weekStats.read,'صفحة مقروءة'],[weekStats.learned,'صفحة محفوظة'],[weekStats.avgQ,'متوسط الجودة']].map(([n,l])=><View key={l} style={{width:'48%',backgroundColor:c.bg,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:12,marginBottom:8,alignItems:'center'}}><Text style={{color:c.green,fontSize:22,fontWeight:'700'}}>{n}</Text><Text style={{color:c.sub,fontSize:12,marginTop:2}}>{l}</Text></View>)}
          </View>
        </View>

        {/* تجميد الستريك */}
        {canFreezeYesterday&&!daysRef.current.includes(todayS)&&<BP onPress={freezeYesterday} style={{marginTop:14,borderWidth:1.5,borderColor:c.gold,borderRadius:18,paddingVertical:12,alignItems:'center'}}><Text style={{color:c.text,fontSize:15}}>جمّد أمس للحفاظ على الشعلة</Text></BP>}

        {/* مشاركة إنجاز الختمة */}
        {doneKhatmas.length>0&&<View style={{marginTop:14,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16}}>
          <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{'أتممت ختمة: '+(doneKhatmas[0].name||'ختمة')}</Text>
          <BP onPress={()=>{if(!myComs.length)return note('انضم لمجتمع أولاً لتشارك الختمة');setShareK(shareK?null:doneKhatmas[0]);}} style={{marginTop:10,backgroundColor:'#1F4D36',borderRadius:14,paddingVertical:11,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>{shareK?'إلغاء':'شارك الإنجاز مع مجتمعي'}</Text></BP>
          {shareK&&<View style={{marginTop:12}}>
            <Text style={{color:c.sub,textAlign:'right',fontSize:13,marginBottom:6}}>اختر المجتمع:</Text>
            {myComs.map(m=><BP key={m.id} onPress={()=>shareKhatma(shareK,m)} style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',borderWidth:1,borderColor:c.gold,borderRadius:14,padding:12,marginTop:6,backgroundColor:c.bg}}>
              <Text style={{color:c.text,fontWeight:'700'}}>{m.name}</Text>
              <Text style={{color:c.green,fontSize:12}}>{m.role==='manager'?'مدير':m.role==='admin'?'مشرف':'عضو'}</Text>
            </BP>)}
          </View>}
        </View>}

        {/* إنجازاتك */}
        <View style={{marginTop:22,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:18}}>
          <Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>إنجازاتك</Text>
          <View style={{flexDirection:'row-reverse',justifyContent:'space-around',marginTop:14}}>
            <View style={{alignItems:'center'}}><Text style={{color:c.green,fontSize:22,fontWeight:'700'}}>{S.cur}</Text><Text style={{color:c.sub,fontSize:12}}>أيام متتالية</Text></View>
            <View style={{alignItems:'center'}}><Text style={{color:c.green,fontSize:22,fontWeight:'700'}}>{totalPagesRead(readLog)}</Text><Text style={{color:c.sub,fontSize:12}}>صفحة مقروءة</Text></View>
            <View style={{alignItems:'center'}}><Text style={{color:c.green,fontSize:22,fontWeight:'700'}}>{khatmas.filter(k=>k.status==='done').length}</Text><Text style={{color:c.sub,fontSize:12}}>ختمة مكتملة</Text></View>
          </View>
          {(()=>{const b=[];if(S.cur>=7)b.push('أسبوع متواصل');if(totalPagesRead(readLog)>=100)b.push('100 صفحة');if(khatmas.some(k=>k.status==='done'))b.push('ختمة مكتملة');return b.length>0?<View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:14}}>{b.map(x=><View key={x} style={{backgroundColor:'#F3DC8A',borderRadius:12,paddingVertical:5,paddingHorizontal:10,marginLeft:6,marginTop:6}}><Text style={{color:'#1B1B18',fontSize:12,fontWeight:'700'}}>{x}</Text></View>)}</View>:null;})()}
        </View>
      </ScrollView></FadeIn>}
      {view==='account'&&<FadeIn><ScrollView contentContainerStyle={{padding:20,alignItems:'center',paddingBottom:28}}>
          {user&&(()=>{
            const at=ageText(ageInput);
            const pm=/^\d{4}-\d{2}-\d{2}$/.test(ageInput||'')?ageInput.split('-').map(Number):null;
            const bday=pm?(pm[2]+' '+MONTHS_AR[pm[1]-1]+' '+pm[0]):'غير محدد';
            const startMs=Math.min(...[user.created_at, firstActive].filter(Boolean).map(x=>new Date(x).getTime()).filter(x=>!isNaN(x)));
            const days=isFinite(startMs)?Math.max(0,Math.floor((Date.now()-startMs)/86400000)):null;
            const row=(k,v)=><View style={{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:12}}><Text style={{color:c.sub}}>{k}</Text><Text style={{color:c.text,fontWeight:'700',flexShrink:1,textAlign:'left'}}>{v}</Text></View>;
            const av=user.user_metadata&&user.user_metadata.avatar_url;
            return <View style={{width:'100%',backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16}}>
              <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
                <Text style={{color:c.text,fontSize:16,fontWeight:'700'}}>معلومات الحساب</Text>
                <BP onPress={()=>setEditProfile(true)} hitSlop={10}><Ionicons name="pencil" size={20} color={c.green}/></BP>
              </View>
              <View style={{alignItems:'center',marginTop:12}}>
                {av?<Image source={{uri:av}} style={{width:84,height:84,borderRadius:42}}/>:<View style={{width:84,height:84,borderRadius:42,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name="person" size={36} color={c.gold}/></View>}
                <Text style={{color:c.text,fontSize:18,fontWeight:'700',marginTop:8}}>{myName||'بدون اسم'}</Text>
              </View>
              {row('الاسم المميز',myName||'لم يُحدد بعد')}
              {row('تاريخ الميلاد',bday)}
              {row('العمر',at?(at.years+' سنة و '+at.days+' يوم'):'غير محدد')}
              {row('حساب جوجل',user.email||'—')}
              {row('عمر الحساب',days!==null?(days+' يوم'):'—')}
              {row('نوع العضوية','مجانية')}
            </View>;})()}
          {!user&&<>
            <Text style={{color:c.sub,textAlign:'center'}}>لست مسجّلاً الدخول</Text>
            <BP onPress={()=>signInWithGoogle().then(x=>{if(x)note('تم تسجيل الدخول');}).catch(e=>note('تعذر تسجيل الدخول: '+(e.message||e)))} style={{marginTop:18,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:13,paddingHorizontal:26,flexDirection:'row-reverse',alignItems:'center'}}><Ionicons name="logo-google" size={20} color="#FFFFFF"/><Text style={{color:'#FFFFFF',fontSize:16,marginRight:10}}>تسجيل الدخول بـ Google</Text></BP>
          </>}
          {user&&<BP onPress={()=>signOut().then(()=>{setView('home');note('تم تسجيل الخروج');}).catch(()=>note('تعذر تسجيل الخروج'))} style={{marginTop:22,borderWidth:1.5,borderColor:'#B3261E',borderRadius:14,paddingVertical:13,paddingHorizontal:40}}><Text style={{color:'#B3261E',fontSize:16}}>تسجيل الخروج</Text></BP>}
          <BP onPress={()=>setView('home')} style={{marginTop:16,padding:8}}><Text style={{color:c.green,fontSize:15}}>رجوع</Text></BP>
          <Modal visible={editProfile} transparent animationType="fade" onRequestClose={()=>setEditProfile(false)}>
            <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.55)',justifyContent:'center',padding:22}}>
              <View style={{backgroundColor:c.page,borderRadius:20,borderWidth:1.5,borderColor:c.gold,padding:18}}>
                <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right'}}>تعديل الاسم وتاريخ الميلاد</Text>
                <TextInput value={nameInput} onChangeText={setNameInput} placeholder="الاسم المميز" placeholderTextColor={c.sub} autoCapitalize="none" style={{borderWidth:1,borderColor:c.gold,borderRadius:12,padding:10,color:c.text,textAlign:'right',marginTop:12}}/>
                <DatePick value={ageInput} onChange={setAgeInput} c={c}/>
                <View style={{flexDirection:'row-reverse',marginTop:14}}>
                  <BP onPress={()=>setEditProfile(false)} style={{flex:1,marginLeft:6,borderWidth:1.5,borderColor:c.gold,borderRadius:12,paddingVertical:10,alignItems:'center'}}><Text style={{color:c.text}}>إلغاء</Text></BP>
                  <BP onPress={saveMyProfile} style={{flex:1,marginRight:6,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:10,alignItems:'center'}}><Text style={{color:'#FFFFFF'}}>حفظ</Text></BP>
                </View>
              </View>
            </View>
          </Modal>
        </ScrollView></FadeIn>}
      {view==='khatma'&&<FadeIn><ScrollView contentContainerStyle={{padding:20,paddingBottom:28}}>
        {kCreating?<>
          <Text style={{color:c.text,fontSize:22,fontWeight:'700',textAlign:'right',marginTop:6}}>{kEdit?'تعديل الختمة':'ختمة جديدة'}</Text>
          <TextInput value={kName} onChangeText={setKName} placeholder="اسم الختمة" placeholderTextColor={c.sub} style={{marginTop:14,borderWidth:1,borderColor:c.gold,borderRadius:14,padding:12,color:c.text,textAlign:'right'}}/>
          <Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right',marginTop:18}}>مدة الختمة</Text>
          <View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:10,gap:8}}>
            {[7,10,15,30].map(d=><BP key={d} onPress={()=>{setKDays(d);setKCustom('');}} style={{paddingVertical:10,paddingHorizontal:16,borderRadius:12,borderWidth:1.5,borderColor:c.gold,backgroundColor:!kCustom&&kDays===d?'#1F4D36':'transparent'}}><Text style={{color:!kCustom&&kDays===d?'#FFFFFF':c.text,fontSize:15}}>{d+' يوم'}</Text></BP>)}
          </View>
          <TextInput value={kCustom} onChangeText={setKCustom} keyboardType="number-pad" placeholder="عدد أيام مخصص" placeholderTextColor={c.sub} style={{marginTop:10,borderWidth:1,borderColor:c.gold,borderRadius:14,padding:12,color:c.text,textAlign:'center'}}/>
          <Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right',marginTop:22}}>قراءة الورد</Text>
          {KP_LIST.map(([key,name])=><View key={key} style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:10,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:12}}>
            <Text style={{color:c.text,fontSize:15}}>{name}</Text>
            <View style={{flexDirection:'row-reverse'}}>
              {[['before','قبل'],['after','بعد']].map(([v,l])=><BP key={v} onPress={()=>setKPray({...kPray,[key]:v})} style={{paddingVertical:6,paddingHorizontal:12,borderRadius:10,marginHorizontal:4,backgroundColor:kPray[key]===v?'#1F4D36':c.band}}><Text style={{color:kPray[key]===v?'#FFFFFF':c.text}}>{l}</Text></BP>)}
            </View>
          </View>)}
          {renderGrid(kSched,setKSched)}
          <BP onPress={saveKhatmaForm} style={{marginTop:24,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:14,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:17}}>{kEdit?'حفظ التعديل':'ابدأ الختمة'}</Text></BP>
          {kh&&<BP onPress={()=>{setKCreating(false);setKEdit(null);}} style={{marginTop:10,paddingVertical:12,alignItems:'center'}}><Text style={{color:c.green,fontSize:15}}>إلغاء</Text></BP>}
        </>:(kDetail&&kh)?<>
          <BP onPress={()=>setKDetail(false)} style={{marginTop:6,paddingVertical:6}}><Text style={{color:c.green,fontSize:15,textAlign:'right'}}>{'< ختماتي'}</Text></BP>
          <Text style={{color:c.text,fontSize:22,fontWeight:'700',textAlign:'right',marginTop:8}}>{kh.name||'ختمة'}</Text>
          <Text style={{color:c.sub,textAlign:'right',marginTop:4}}>{'المدة: '+kh.days+' يوم • بدأت '+kh.start}</Text>
          <View style={{marginTop:16,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:18}}>
            <Text style={{color:c.green,fontSize:28,fontWeight:'700'}}>{kst.pct+'%'}</Text>
            <View style={{height:10,borderRadius:5,backgroundColor:c.gold+'66',marginTop:10,overflow:'hidden'}}><View style={{width:kst.pct+'%',height:10,backgroundColor:c.green}}/></View>
            <View style={{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:12}}><Text style={{color:c.sub}}>{'المقروءة: '+kst.done}</Text><Text style={{color:c.sub}}>{'المتبقي: '+kst.remaining}</Text></View>
            <Text style={{color:c.sub,textAlign:'right',marginTop:10}}>{'الأيام المتبقية: '+kst.daysLeft}</Text>
            <Text style={{color:kst.behind>0?'#B3261E':c.green,textAlign:'right',marginTop:10,fontWeight:'700'}}>{kst.behind>0?'متأخر '+kst.behind+' صفحة، الورد اليومي زاد للتعويض':'أنت على المسار'}</Text>
          </View>
          <BP onPress={()=>{const arr=[...khatmaDoneSet(kh,readLog)];const mp=arr.length?Math.max(...arr):0;sendShot({kh:{name:kh.name||'ختمة',start:kh.start,days:kh.days,pct:kst.pct,done:kst.done,remaining:kst.remaining,daysLeft:kst.daysLeft,last:mp?('صفحة '+mp+' - '+lastAyahOnPage(mp)):'لم تبدأ القراءة بعد'}},'ختمتي '+(kh.name||'')+' على قُرّاء: '+kst.pct+'%');}} style={{marginTop:16,borderWidth:1.5,borderColor:'#1F4D36',borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#1F4D36',fontSize:16,fontWeight:'700'}}>مشاركة الختمة</Text></BP>
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>{'ورد اليوم: '+kst.daily+' صفحة'}</Text>
          {KP_LIST.map(([key,name])=>{const on=kst.todayOn[key];return <View key={key} style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:10,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:12}}>
            <View><Text style={{color:c.text,fontSize:15,textAlign:'right'}}>{name}</Text><Text style={{color:c.sub,fontSize:12,textAlign:'right'}}>{on?(kh.prayers[key]==='after'?'بعد الصلاة':'قبل الصلاة'):'يوم راحة لهذه الصلاة'}</Text></View>
            <Text style={{color:on?c.green:c.sub,fontSize:16,fontWeight:'700'}}>{on?kst.slotPages+' صفحات':'—'}</Text>
          </View>;})}
          {renderPages()}
          <BP onPress={()=>setView('m')} style={{marginTop:22,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:13,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>متابعة القراءة</Text></BP>
          <BP onPress={()=>setView('log')} style={{marginTop:10,borderWidth:1.5,borderColor:c.gold,borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>سجّل قراءة اليوم</Text></BP>
          <BP onPress={()=>startEdit(kh)} style={{marginTop:10,borderWidth:1.5,borderColor:c.gold,borderRadius:16,paddingVertical:12,alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>تعديل الختمة</Text></BP>
          <BP onPress={cancelKhatma} style={{marginTop:10,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#B3261E',fontSize:15}}>إلغاء الختمة</Text></BP>
        </>:<>
          <Text style={{color:c.text,fontSize:24,fontWeight:'700',textAlign:'right',marginTop:6}}>ختماتي</Text>
          {khatmas.filter(k=>k.status==='active').length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:10}}>لم تبدأ بأي ختمة بعد</Text>}
          {khatmas.filter(k=>k.status==='active').map(k=>{const ks=khatmaStats(k,readLog,dstr(new Date()));return <BP key={k.id} onPress={()=>{setSelKh(k.id);setKDetail(true);}} style={{marginTop:12,backgroundColor:c.head,borderRadius:22,borderWidth:1,borderColor:c.gold,padding:16}}>
            <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:c.text,fontSize:17,fontWeight:'700'}}>{k.name||'ختمة'}</Text><Text style={{color:c.green,fontSize:18,fontWeight:'700'}}>{ks.pct+'%'}</Text></View>
            <View style={{height:8,borderRadius:4,backgroundColor:c.band,marginTop:10,overflow:'hidden'}}><View style={{width:ks.pct+'%',height:8,backgroundColor:c.green}}/></View>
            <Text style={{color:c.sub,textAlign:'right',marginTop:8,fontSize:12}}>{'المتبقي: '+ks.remaining+' صفحة'}</Text>
          </BP>;})}
          <BP onPress={()=>{resetKForm();setKCreating(true);}} style={{marginTop:16,backgroundColor:'#1F4D36',borderRadius:16,paddingVertical:13,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>+ ختمة جديدة</Text></BP>
          {khatmas.filter(k=>k.status!=='active').length>0&&<View style={{marginTop:26}}>
            <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right'}}>الختمات السابقة</Text>
            {khatmas.filter(k=>k.status!=='active').map(k=><View key={k.id} style={{marginTop:10,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:12}}>
              <Text style={{color:c.text,textAlign:'right'}}>{(k.name||'ختمة')+' • '+(k.status==='done'?'مكتملة':'ملغاة')}</Text>
              <Text style={{color:c.sub,textAlign:'right',marginTop:4}}>{k.start+(k.endDay?' إلى '+k.endDay:'')}</Text>
            </View>)}
          </View>}
        </>}
        <BP onPress={()=>{if(kDetail||kCreating){setKDetail(false);setKCreating(false);setKEdit(null);}else{setView('home');}}} style={{marginTop:20,padding:8}}><Text style={{color:c.green,textAlign:'center'}}>{(kDetail||kCreating)?'رجوع إلى ختماتي':'رجوع إلى الرئيسية'}</Text></BP>
      </ScrollView></FadeIn>}
      {view==='com'&&<FadeIn><ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
        <View style={{backgroundColor:'#1F4D36',borderRadius:24,borderWidth:1.5,borderColor:c.gold,padding:20}}>
          <Text style={{color:'#F3DC8A',fontSize:24,fontWeight:'700',textAlign:'right'}}>المجتمعات</Text>
          <Text style={{color:'#E9E4D0',textAlign:'right',marginTop:6,lineHeight:22}}>تواصل مع من يقرأ معك، وشارك تجربتك في القراءة</Text>
          {canMakeCom&&<BP onPress={()=>setShowNewCom(!showNewCom)} style={{marginTop:14,backgroundColor:'#F3DC8A',borderRadius:14,paddingVertical:11,alignItems:'center'}}><Text style={{color:'#1B1B18',fontSize:16,fontWeight:'700'}}>{showNewCom?'إلغاء':'+ إنشاء مجتمع'}</Text></BP>}
        </View>
        {!user&&<Text style={{color:c.sub,textAlign:'right',marginTop:16}}>سجّل دخولك للوصول إلى المجتمعات</Text>}
        {user&&showNewCom&&<View style={cardS}>
          <TextInput value={nName} onChangeText={setNName} placeholder="اسم المجتمع" placeholderTextColor={c.sub} style={inputS}/>
          <TextInput value={nDesc} onChangeText={setNDesc} placeholder="وصف المجتمع وهدفه" placeholderTextColor={c.sub} multiline style={{...inputS,minHeight:70}}/>
          <Text style={{color:c.text,textAlign:'right',marginTop:12,fontWeight:'700'}}>ظهور المجتمع</Text>
          <View style={{flexDirection:'row-reverse',marginTop:8}}>
            <BP onPress={()=>setNVis('public')} style={chipS(nVis==='public')}><Text style={{color:nVis==='public'?'#FFFFFF':c.text}}>عام</Text></BP>
            <BP onPress={()=>setNVis('private')} style={chipS(nVis==='private')}><Text style={{color:nVis==='private'?'#FFFFFF':c.text}}>خاص</Text></BP>
          </View>
          <Text style={{color:c.sub,textAlign:'right',marginTop:6,fontSize:12}}>العام يظهر في البحث والقائمة، والخاص لا يظهر إلا لمن عنده الرمز</Text>
          <BP onPress={()=>{if(!nName.trim()){note('أدخل اسم المجتمع');return;}act(()=>CM.createCommunity(nName.trim(),nDesc.trim(),nVis),member&&member.role==='owner'?'تم إنشاء المجتمع':'أُرسل الطلب، بانتظار موافقة المدير العام');setNName('');setNDesc('');setShowNewCom(false);setTimeout(loadCom,900);}} style={primaryB}><Text style={{color:'#FFFFFF',fontSize:16}}>إرسال</Text></BP>
        </View>}
        {user&&<>
          <View style={{flexDirection:'row-reverse',marginTop:16,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:4}}>
            {[['search','البحث'],['mine','مجتمعاتي'],['public','المجتمعات العامة']].map(([k,l])=><BP key={k} onPress={()=>setComTab(k)} style={{flex:1,paddingVertical:10,borderRadius:14,backgroundColor:comTab===k?'#1F4D36':'transparent',alignItems:'center'}}><Text style={{color:comTab===k?'#F3DC8A':c.text,fontSize:14,fontWeight:'700'}}>{l}</Text></BP>)}
          </View>

          {comTab==='search'&&<>
            <View style={{flexDirection:'row-reverse',marginTop:14}}>
              <BP onPress={()=>setSearchMode('name')} style={{flex:1,marginLeft:6,paddingVertical:12,borderRadius:16,borderWidth:1.5,borderColor:c.gold,backgroundColor:searchMode==='name'?'#1F4D36':'transparent',alignItems:'center'}}><Text style={{color:searchMode==='name'?'#F3DC8A':c.text}}>البحث بالاسم</Text></BP>
              <BP onPress={()=>setSearchMode('code')} style={{flex:1,marginRight:6,paddingVertical:12,borderRadius:16,borderWidth:1.5,borderColor:c.gold,backgroundColor:searchMode==='code'?'#1F4D36':'transparent',alignItems:'center'}}><Text style={{color:searchMode==='code'?'#F3DC8A':c.text}}>البحث بالرمز</Text></BP>
            </View>
            {searchMode==='name'?<View style={{flexDirection:'row-reverse',marginTop:12}}>
              <TextInput value={comQ} onChangeText={setComQ} placeholder="اسم المجتمع" placeholderTextColor={c.sub} style={{...inputS,flex:1,marginTop:0}}/>
              <BP onPress={()=>{CM.searchCommunities(comQ.trim()).then(setComRes).catch(()=>setComRes([]));}} style={{marginRight:8,backgroundColor:'#1F4D36',borderRadius:14,paddingVertical:12,paddingHorizontal:14,justifyContent:'center'}}><Text style={{color:'#FFFFFF'}}>بحث</Text></BP>
            </View>:<View style={{flexDirection:'row-reverse',marginTop:12}}>
              <TextInput value={joinCode} onChangeText={setJoinCode} autoCapitalize="characters" placeholder="اكتب رمز الدعوة" placeholderTextColor={c.sub} style={{...inputS,flex:1,marginTop:0}}/>
              <BP onPress={()=>{if(!joinCode.trim())return;act(()=>CM.redeemInvite(joinCode.trim()),'انضممت للمجتمع');setJoinCode('');setTimeout(loadCom,900);}} style={{marginRight:8,backgroundColor:'#1F4D36',borderRadius:14,paddingHorizontal:14,justifyContent:'center'}}><Text style={{color:'#FFFFFF'}}>انضمام</Text></BP>
            </View>}
            {searchMode==='name'&&comRes.map(x=><BP key={x.id} onPress={()=>openCom(x)} style={{...cardS,flexDirection:'row-reverse',alignItems:'center'}}>
              <CAvatar u={x.avatar_url} n={x.name} s={52}/>
              <View style={{flex:1,marginRight:12}}><Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right'}}>{x.name}</Text></View>
              <View style={{backgroundColor:x.visibility==='private'?c.band:'#F3DC8A',borderRadius:10,paddingVertical:3,paddingHorizontal:10}}><Text style={{color:x.visibility==='private'?'#F3DC8A':'#1B1B18',fontSize:11,fontWeight:'700'}}>{x.visibility==='private'?'خاص':'عام'}</Text></View>
            </BP>)}
          </>}

          {comTab==='mine'&&<>
            {myComs.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:16}}>لست عضواً في أي مجتمع بعد</Text>}
            {myComs.map(m=><BP key={m.id} onPress={()=>openCom(m)} style={{...cardS,flexDirection:'row-reverse',alignItems:'center'}}>
              <CAvatar u={m.avatar_url} n={m.name} s={52}/>
              <View style={{flex:1,marginRight:12}}><Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right'}}>{m.name}</Text></View>
              <View style={{backgroundColor:m.role==='manager'?'#F3DC8A':c.band,borderRadius:10,paddingVertical:3,paddingHorizontal:10}}><Text style={{color:m.role==='manager'?'#1B1B18':'#F3DC8A',fontSize:11,fontWeight:'700'}}>{m.role==='manager'?'مدير':m.role==='admin'?'مشرف':'عضو'}</Text></View>
            </BP>)}
          </>}

          {comTab==='public'&&<>
            {discover.filter(x=>!myComs.some(m=>m.id===x.id)).length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:16}}>لا توجد مجتمعات عامة جديدة</Text>}
            {discover.filter(x=>!myComs.some(m=>m.id===x.id)).map(x=><BP key={x.id} onPress={()=>openCom(x)} style={{...cardS,flexDirection:'row-reverse',alignItems:'center'}}>
              <CAvatar u={x.avatar_url} n={x.name} s={52}/>
              <View style={{flex:1,marginRight:12}}><Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right'}}>{x.name}</Text>{!!x.description&&<Text numberOfLines={1} style={{color:c.sub,textAlign:'right',marginTop:2,fontSize:12}}>{x.description}</Text>}</View>
              <View style={{backgroundColor:'#F3DC8A',borderRadius:10,paddingVertical:3,paddingHorizontal:10}}><Text style={{color:'#1B1B18',fontSize:11,fontWeight:'700'}}>عام</Text></View>
            </BP>)}
          </>}

          {member&&member.role==='owner'&&pendingComs.length>0&&<>
            <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>طلبات إنشاء المجتمعات</Text>
            {pendingComs.map(x=><View key={x.id} style={cardS}>
              <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right'}}>{x.name}</Text>
              {!!x.description&&<Text style={{color:c.sub,textAlign:'right',marginTop:4}}>{x.description}</Text>}
              <View style={{flexDirection:'row-reverse',marginTop:6}}>
                <BP onPress={()=>{act(()=>CM.reviewCommunity(x.id,true),'تمت الموافقة');setTimeout(loadCom,800);}} style={{...primaryB,flex:1,marginLeft:6}}><Text style={{color:'#FFFFFF'}}>موافقة</Text></BP>
                <BP onPress={()=>{act(()=>CM.reviewCommunity(x.id,false,'لم يستوفِ المعايير'),'تم الرفض');setTimeout(loadCom,800);}} style={{...dangerB,flex:1,marginRight:6}}><Text style={{color:'#B3261E'}}>رفض</Text></BP>
              </View>
            </View>)}
          </>}
          {member&&member.role==='owner'&&reports.length>0&&<>
            <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>البلاغات المفتوحة</Text>
            {reports.map(r=><View key={r.id} style={cardS}>
              <Text style={{color:c.text,textAlign:'right',lineHeight:22}}>{r.posts?.body||'منشور محذوف'}</Text>
              <Text style={{color:c.sub,textAlign:'right',marginTop:6}}>{'السبب: '+(r.reason||'غير محدد')}</Text>
              <View style={{flexDirection:'row-reverse',marginTop:6}}>
                <BP onPress={()=>{act(()=>CM.deletePost(r.post_id),'تم حذف المنشور');setTimeout(loadCom,800);}} style={{...primaryB,flex:1,marginLeft:6,backgroundColor:'#B3261E'}}><Text style={{color:'#FFFFFF'}}>حذف المنشور</Text></BP>
                <BP onPress={()=>{act(()=>CM.closeReport(r.id),'تم إغلاق البلاغ');setTimeout(loadCom,800);}} style={{...ghostB,flex:1,marginRight:6}}><Text style={{color:c.text}}>إغلاق البلاغ</Text></BP>
              </View>
            </View>)}
          </>}
        </>}
        <BP onPress={()=>setView('home')} style={{marginTop:24,padding:8}}><Text style={{color:c.green,textAlign:'center'}}>رجوع إلى الرئيسية</Text></BP>
      </ScrollView></FadeIn>}
      {view==='comd'&&selC&&<ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
        <View style={{backgroundColor:'#1F4D36',borderRadius:24,borderWidth:1.5,borderColor:c.gold,padding:20,alignItems:'center'}}>
          <CAvatar u={selC.avatar_url} n={selC.name} s={84}/>
          <Text style={{color:'#F3DC8A',fontSize:22,fontWeight:'700',marginTop:12}}>{selC.name}</Text>
          {(cRole==='manager'||cRole==='admin'||member?.role==='owner')&&<BP onPress={pickCommAvatar} style={{marginTop:10,backgroundColor:'#F3DC8A',borderRadius:12,paddingVertical:7,paddingHorizontal:14}}><Text style={{color:'#1B1B18',fontSize:13,fontWeight:'700'}}>تغيير صورة المجتمع</Text></BP>}
          <View style={{flexDirection:'row',marginTop:10}}>
            <View style={{backgroundColor:'#F3DC8A',borderRadius:10,paddingVertical:4,paddingHorizontal:10}}><Text style={{color:'#1B1B18',fontSize:12,fontWeight:'700'}}>{cRole==='manager'?'مدير المجتمع':cRole==='admin'?'مشرف':cRole==='member'?'عضو':'غير منضم'}</Text></View>
            <View style={{backgroundColor:'rgba(255,255,255,0.15)',borderRadius:10,paddingVertical:4,paddingHorizontal:10,marginRight:8}}><Text style={{color:'#E9E4D0',fontSize:12}}>{selC.visibility==='private'?'خاص':'عام'}</Text></View>
          </View>
        </View>
        <View style={{...cardS,marginTop:14}}>
          <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>تفاصيل المجتمع</Text>
          {!!selC.description&&<Text style={{color:c.sub,textAlign:'right',marginTop:6,lineHeight:22}}>{selC.description}</Text>}
          <Text style={{color:c.sub,textAlign:'right',marginTop:8,fontSize:12}}>{'عدد الأعضاء: '+cMembers.length}</Text>
        </View>
        {!cRole&&<View style={cardS}>
          {cJoin==='pending'?<Text style={{color:c.text,textAlign:'right'}}>طلبك قيد المراجعة من مدير المجتمع</Text>:<>
            {cJoin==='rejected'&&<Text style={{color:'#B3261E',textAlign:'right',marginBottom:6}}>تم رفض طلبك السابق</Text>}
            <BP onPress={()=>{act(()=>CM.requestJoin(selC.id),'أُرسل طلب الانضمام');setTimeout(()=>refreshC(selC),800);}} style={primaryB}><Text style={{color:'#FFFFFF',fontSize:16}}>طلب انضمام</Text></BP>
          </>}
        </View>}
        {cRole==='manager'&&<View style={cardS}>
          <BP onPress={()=>{setEName(selC.name);setEDesc(selC.description||'');setEVis(selC.visibility||'public');setCEdit(!cEdit);}} style={ghostB}><Text style={{color:c.text}}>{cEdit?'إغلاق التعديل':'تعديل المجتمع'}</Text></BP>
          {cEdit&&<>
            <TextInput value={eName} onChangeText={setEName} placeholder="اسم المجتمع" placeholderTextColor={c.sub} style={inputS}/>
            <TextInput value={eDesc} onChangeText={setEDesc} placeholder="وصف المجتمع" placeholderTextColor={c.sub} multiline style={{...inputS,minHeight:60}}/>
            <View style={{flexDirection:'row-reverse',marginTop:10}}>
              <BP onPress={()=>setEVis('public')} style={chipS(eVis==='public')}><Text style={{color:eVis==='public'?'#FFFFFF':c.text}}>عام</Text></BP>
              <BP onPress={()=>setEVis('private')} style={chipS(eVis==='private')}><Text style={{color:eVis==='private'?'#FFFFFF':c.text}}>خاص</Text></BP>
            </View>
            <BP onPress={()=>{act(()=>CM.updateCommunity(selC.id,eName.trim(),eDesc.trim(),eVis),'تم حفظ التعديل');setCEdit(false);setSelC({...selC,name:eName.trim(),description:eDesc.trim(),visibility:eVis});}} style={primaryB}><Text style={{color:'#FFFFFF'}}>حفظ التعديل</Text></BP>
          </>}
          <BP onPress={()=>{act(()=>CM.deleteCommunity(selC.id),'تم حذف المجتمع');setTimeout(()=>{loadCom();setView('com');},700);}} style={dangerB}><Text style={{color:'#B3261E'}}>حذف المجتمع</Text></BP>
        </View>}
        {cRole&&cRole!=='manager'&&<BP onPress={()=>{act(()=>CM.leaveCommunity(selC.id),'تم الخروج من المجتمع');setTimeout(()=>{loadCom();setView('com');},700);}} style={dangerB}><Text style={{color:'#B3261E'}}>الخروج من المجتمع</Text></BP>}
        {cRole&&<>
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>الأعضاء ({cMembers.length})</Text>
          {cMembers.map(m=><View key={m.user_id} style={cardS}>
            <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
              <BP onPress={()=>{setPubUser({id:m.user_id,name:m.display_name});setView('pub');}}><Text style={{color:c.text,fontWeight:'700'}}>{m.display_name||'عضو'}</Text></BP>
              <Text style={{color:m.role==='manager'?c.green:c.sub,fontSize:12,fontWeight:'700'}}>{m.role==='manager'?'مدير':m.role==='admin'?'مشرف':'عضو'}</Text>
            </View>
            {(cRole==='manager'||member?.role==='owner')&&m.role!=='manager'&&m.user_id!==user?.id&&<View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:8}}>
              {m.role==='member'&&<BP onPress={()=>{act(()=>CM.manageMember(selC.id,m.user_id,'promote'),'تمت الترقية لمشرف');setTimeout(()=>refreshMembers(selC),700);}} style={{marginLeft:8,marginTop:4}}><Text style={{color:c.green,fontSize:13}}>ترقية لمشرف</Text></BP>}
              {m.role==='admin'&&<BP onPress={()=>{act(()=>CM.manageMember(selC.id,m.user_id,'demote'),'تم التنزيل لعضو');setTimeout(()=>refreshMembers(selC),700);}} style={{marginLeft:8,marginTop:4}}><Text style={{color:c.green,fontSize:13}}>تنزيل لعضو</Text></BP>}
              <BP onPress={()=>{act(()=>CM.manageMember(selC.id,m.user_id,'remove'),'تمت الإزالة');setTimeout(()=>refreshMembers(selC),700);}} style={{marginLeft:8,marginTop:4}}><Text style={{color:c.sub,fontSize:13}}>إزالة</Text></BP>
              <BP onPress={()=>{act(()=>CM.manageMember(selC.id,m.user_id,'ban'),'تم الحظر');setTimeout(()=>refreshMembers(selC),700);}} style={{marginLeft:8,marginTop:4}}><Text style={{color:'#B3261E',fontSize:13}}>حظر</Text></BP>
            </View>}
          </View>)}
          {(cRole==='manager'||cRole==='admin'||member?.role==='owner')&&<>
            <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>الدعوات</Text>
            <View style={cardS}>
              <Text style={{color:c.text,textAlign:'right',fontWeight:'700'}}>مدة الرمز</Text>
              <View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:6}}>{[1,3,7,30].map(d=><BP key={d} onPress={()=>setInvDays(d)} style={chipS(invDays===d)}><Text style={{color:invDays===d?'#FFFFFF':c.text}}>{d+' يوم'}</Text></BP>)}</View>
              <Text style={{color:c.text,textAlign:'right',fontWeight:'700',marginTop:12}}>عدد من يدخل بالرمز</Text>
              <View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:6}}>{[1,5,10,50].map(n=><BP key={n} onPress={()=>setInvMax(n)} style={chipS(invMax===n)}><Text style={{color:invMax===n?'#FFFFFF':c.text}}>{n+' شخص'}</Text></BP>)}</View>
              <BP onPress={()=>{act(()=>CM.createInviteCode(selC.id,invDays,invMax),'تم إنشاء الرمز');setTimeout(()=>refreshMembers(selC),700);}} style={primaryB}><Text style={{color:'#FFFFFF'}}>إنشاء رمز دعوة</Text></BP>
              <Text style={{color:c.sub,textAlign:'right',marginTop:8,fontSize:12}}>لا يمكن إنشاء أكثر من رمز فعّال لنفس المجتمع في نفس الوقت</Text>
            </View>
            {cInvites.map(inv=><View key={inv.id} style={cardS}>
              <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{inv.email?('إيميل: '+inv.email):('الرمز: '+inv.code)}</Text>
              <Text style={{color:c.sub,textAlign:'right',marginTop:4,fontSize:12}}>{'مستخدم '+inv.uses+' من '+inv.max_uses+' • تنتهي '+String(inv.expires_at||'').slice(0,10)}</Text>
              <View style={{flexDirection:'row-reverse',marginTop:8}}><BP onPress={()=>{Clipboard.setStringAsync(inv.code||'').then(()=>note('تم نسخ الرمز')).catch(()=>note('تعذر النسخ'));}} style={{marginLeft:16}}><Text style={{color:c.green,fontSize:13,fontWeight:'700'}}>نسخ الرمز</Text></BP><BP onPress={()=>{act(()=>CM.revokeInvite(inv.id),'تم إلغاء الدعوة');setTimeout(()=>refreshMembers(selC),700);}}><Text style={{color:'#B3261E',fontSize:13}}>إلغاء الدعوة</Text></BP></View>
            </View>)}
          </>}
        </>}
        {(cRole==='manager'||member?.role==='owner')&&cReqs.length>0&&<>
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>طلبات الانضمام</Text>
          {cReqs.map(r=><View key={r.user_id} style={cardS}>
            <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{r.display_name||'مستخدم'}</Text><Text style={{color:c.sub,textAlign:'right',fontSize:12}}>{'يطلب الانضمام • '+String(r.created_at||'').slice(0,10)}</Text>
            <View style={{flexDirection:'row-reverse',marginTop:6}}>
              <BP onPress={()=>{act(()=>CM.reviewJoin(selC.id,r.user_id,true),'تمت الموافقة');setTimeout(()=>refreshC(selC),700);}} style={{...primaryB,flex:1,marginLeft:6}}><Text style={{color:'#FFFFFF'}}>قبول</Text></BP>
              <BP onPress={()=>{act(()=>CM.reviewJoin(selC.id,r.user_id,false),'تم الرفض');setTimeout(()=>refreshC(selC),700);}} style={{...dangerB,flex:1,marginRight:6}}><Text style={{color:'#B3261E'}}>رفض</Text></BP>
            </View>
          </View>)}
        </>}
        {cRole&&<>
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>المجموعات</Text>
          <View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:10}}>
            {cGroups.map(g=><BP key={g.id} onPress={()=>openGroup(g)} style={{width:'47%',aspectRatio:1,margin:'1.5%',backgroundColor:c.head,borderRadius:20,borderWidth:1.5,borderColor:c.gold,padding:12,justifyContent:'space-between'}}>
              <View style={{width:40,height:40,borderRadius:20,backgroundColor:'#1F4D36',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#F3DC8A',fontWeight:'700'}}>{avatarOf(g.name)}</Text></View>
              <Text numberOfLines={2} style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{g.name}</Text>
            </BP>)}
            {cRole==='manager'&&<BP onPress={()=>setShowNewGroup(!showNewGroup)} style={{width:'47%',aspectRatio:1,margin:'1.5%',borderRadius:20,borderWidth:1.5,borderColor:c.gold,borderStyle:'dashed',alignItems:'center',justifyContent:'center'}}><Text style={{color:c.green,fontSize:40}}>+</Text></BP>}
          </View>
          {cGroups.length===0&&cRole!=='manager'&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لا توجد مجموعات بعد</Text>}
          {cRole==='manager'&&showNewGroup&&<View style={cardS}>
            <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>نشر مجموعة جديدة</Text>
            <TextInput value={gName} onChangeText={setGName} placeholder="اسم المجموعة" placeholderTextColor={c.sub} style={inputS}/>
            <TextInput value={gDesc} onChangeText={setGDesc} placeholder="وصف المجموعة" placeholderTextColor={c.sub} style={inputS}/>
            <BP onPress={()=>{if(!gName.trim()){note('أدخل اسم المجموعة');return;}act(()=>CM.createGroup(selC.id,gName.trim(),gDesc.trim()),'تم نشر المجموعة');setGName('');setGDesc('');setShowNewGroup(false);setTimeout(()=>refreshC(selC),700);}} style={primaryB}><Text style={{color:'#FFFFFF'}}>نشر المجموعة</Text></BP>
          </View>}
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>منشورات المجتمع</Text>
          <View style={cardS}>
            <TextInput value={postText} onChangeText={setPostText} placeholder="اكتب منشورك" placeholderTextColor={c.sub} multiline style={{...inputS,minHeight:60}}/>
            <BP onPress={()=>{if(!postText.trim())return;act(()=>CM.createPost(selC.id,null,postText.trim(),authorName),'تم النشر');setPostText('');setTimeout(()=>refreshC(selC),600);}} style={primaryB}><Text style={{color:'#FFFFFF'}}>نشر</Text></BP>
          </View>
          {cPosts.map(p=>renderPost(p,()=>refreshC(selC)))}
        </>}
        <BP onPress={()=>{setView('com');loadCom();}} style={{marginTop:24,padding:8}}><Text style={{color:c.green,textAlign:'center'}}>رجوع إلى المجتمعات</Text></BP>
      </ScrollView>}
      {view==='grp'&&selG&&selC&&<ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
        <View style={{backgroundColor:'#1F4D36',borderRadius:24,borderWidth:1.5,borderColor:c.gold,padding:20}}>
          <Text style={{color:'#F3DC8A',fontSize:22,fontWeight:'700',textAlign:'right'}}>{selG.name}</Text>
          {!!selG.description&&<Text style={{color:'#E9E4D0',textAlign:'right',marginTop:8,lineHeight:22}}>{selG.description}</Text>}
        </View>
        {!gMember&&(gStatus==='pending'?<View style={cardS}><Text style={{color:c.text,textAlign:'right'}}>طلبك قيد المراجعة من مشرف المجموعة</Text></View>:<>
          {gStatus==='rejected'&&<Text style={{color:'#B3261E',textAlign:'right',marginTop:12}}>تم رفض طلبك السابق</Text>}
          <BP onPress={()=>{act(()=>CM.requestGroupJoin(selG.id),'أُرسل طلب الانضمام للمجموعة');setTimeout(()=>refreshG(selG),700);}} style={{...primaryB,marginTop:16}}><Text style={{color:'#FFFFFF',fontSize:16}}>طلب انضمام للمجموعة</Text></BP>
        </>)}
        {(cRole==='manager'||cRole==='admin'||member?.role==='owner'||gMember)&&<>
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>المحادثة</Text>
          {gMsgs.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>لا توجد رسائل بعد</Text>}
          {gMsgs.map(m=>{const mine=m.author_id===user?.id;return <View key={m.id} style={{marginTop:10,alignSelf:mine?'flex-start':'flex-end',maxWidth:'82%',backgroundColor:mine?'#1F4D36':c.head,borderRadius:16,borderWidth:mine?0:1,borderColor:c.gold,padding:12}}>
            <Text style={{color:mine?'#F3DC8A':c.sub,fontSize:11,textAlign:'right'}}>{m.author_name||'عضو'}</Text>
            <Text style={{color:mine?'#FFFFFF':c.text,textAlign:'right',marginTop:4,lineHeight:21}}>{m.body}</Text>
            {(mine||cRole==='manager'||cRole==='admin'||member?.role==='owner')&&<BP onPress={()=>{act(()=>CM.deleteGroupMessage(m.id),'تم حذف الرسالة');setTimeout(()=>refreshG(selG),600);}} style={{marginTop:6,alignSelf:'flex-end'}}><Text style={{color:mine?'#F3DC8A':'#B3261E',fontSize:11}}>حذف</Text></BP>}
          </View>;})}
          {gMember&&<View style={{flexDirection:'row-reverse',marginTop:14}}>
            <TextInput value={gText} onChangeText={setGText} placeholder="اكتب رسالة" placeholderTextColor={c.sub} style={{...inputS,flex:1,marginTop:0}}/>
            <BP onPress={()=>{const t=gText.trim();if(!t)return;act(()=>CM.sendGroupMessage(selG.id,t,authorName),'تم الإرسال');setGText('');setTimeout(()=>refreshG(selG),500);}} style={{marginRight:8,backgroundColor:'#1F4D36',borderRadius:14,paddingHorizontal:14,justifyContent:'center'}}><Text style={{color:'#FFFFFF'}}>إرسال</Text></BP>
          </View>}
        </>}
        {(cRole==='manager'||cRole==='admin'||member?.role==='owner'||gMember)&&gReqs.length>0&&<>
          <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:22}}>طلبات الانضمام للمجموعة</Text>
          {gReqs.map(r=><View key={r.user_id} style={cardS}>
            <Text style={{color:c.text,fontWeight:'700',textAlign:'right'}}>{r.display_name||'مستخدم'}</Text>
            <View style={{flexDirection:'row-reverse',marginTop:8}}>
              <BP onPress={()=>{act(()=>CM.reviewGroupJoin(selG.id,r.user_id,true),'تمت الموافقة');setTimeout(()=>refreshG(selG),700);}} style={{...primaryB,flex:1,marginLeft:6}}><Text style={{color:'#FFFFFF'}}>قبول</Text></BP>
              <BP onPress={()=>{act(()=>CM.reviewGroupJoin(selG.id,r.user_id,false),'تم الرفض');setTimeout(()=>refreshG(selG),700);}} style={{...dangerB,flex:1,marginRight:6}}><Text style={{color:'#B3261E'}}>رفض</Text></BP>
            </View>
          </View>)}
        </>}
        <BP onPress={()=>openCom(selC)} style={{marginTop:24,padding:8}}><Text style={{color:c.green,textAlign:'center'}}>رجوع إلى المجتمع</Text></BP>
      </ScrollView>}
      {view==='more'&&<FadeIn><ScrollView contentContainerStyle={{padding:18,paddingBottom:28}}>
        <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:6}}>
          <Text style={{color:c.text,fontSize:24,fontWeight:'700',textAlign:'right'}}>المزيد</Text>
          <Ionicons name="ellipsis-horizontal" size={26} color={c.green}/>
        </View>
        <BP onPress={()=>setView('account')} style={{marginTop:20,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><View style={{flexDirection:'row-reverse',alignItems:'center'}}>{user&&user.user_metadata&&user.user_metadata.avatar_url?<Image source={{uri:user.user_metadata.avatar_url}} style={{width:40,height:40,borderRadius:20,marginLeft:12}}/>:<View style={{width:40,height:40,borderRadius:20,marginLeft:12,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name="person" size={20} color={c.gold}/></View>}<Text style={{color:c.text,fontSize:16,fontWeight:'700'}}>{myName||'حسابي'}</Text></View><Ionicons name="chevron-back" size={18} color={c.sub}/></BP>
        <BP onPress={()=>{setReqMode('received');setView('reqs');}} style={{marginTop:12,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>الطلبات الواردة</Text><Ionicons name="chevron-back" size={18} color={c.sub}/></BP>
        <BP onPress={()=>{setReqMode('sent');setView('reqs');}} style={{marginTop:12,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>الطلبات المرسلة</Text><Ionicons name="chevron-back" size={18} color={c.sub}/></BP>
        {downloads.length>0&&<View style={{marginTop:16}}><Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right'}}>التسجيلات المحمّلة</Text>{downloads.map(d=><DlPlayer key={d.id} item={d} c={c} note={note}/>)}</View>}
        {user&&<MyPublished c={c} note={note} CH={CH}/>}
                <View style={{marginTop:10,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16}}>
          <Text style={{color:c.text,fontSize:16,textAlign:'right',fontWeight:'700'}}>المظهر</Text>
          <View style={{flexDirection:'row-reverse',marginTop:10}}>
            {[['dark','ليلي'],['light','نهاري'],['system','تلقائي']].map(([k,l])=><BP key={k} onPress={()=>{setThemeMode(k);AsyncStorage.setItem('theme',k).catch(()=>{});saveMemo({...memo,theme:k});}} style={chipS(themeMode===k)}><Text style={{color:themeMode===k?'#FFFFFF':c.text}}>{l}</Text></BP>)}
          <BP onPress={()=>setReduceMotion(v=>!v)} style={{marginLeft:8,paddingVertical:10,paddingHorizontal:12,borderWidth:1.5,borderColor:c.gold,borderRadius:12,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:13}}>{reduceMotion?'تشغيل الحركة':'تقليل الحركة'}</Text></BP></View>
        </View>
        <BP onPress={()=>setView('notifs')} style={{marginTop:10,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:16,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:c.text,fontSize:16}}>الإشعارات</Text><Ionicons name="chevron-back" size={18} color={c.sub}/></BP>
        {user&&<BP onPress={()=>signOut().then(()=>{setView('home');note('تم تسجيل الخروج');}).catch(()=>note('تعذر تسجيل الخروج'))} style={{marginTop:24,borderWidth:1.5,borderColor:'#B3261E',borderRadius:16,paddingVertical:13,alignItems:'center'}}><Text style={{color:'#B3261E',fontSize:16}}>تسجيل الخروج</Text></BP>}
        <BP onPress={()=>setView('home')} style={{marginTop:14,padding:10,alignItems:'center'}}><Text style={{color:c.green}}>رجوع إلى الرئيسية</Text></BP>
      </ScrollView></FadeIn>}
      {view==='notifs'&&<ScrollView contentContainerStyle={{padding:18,paddingBottom:28}}>
        <Text style={{color:c.text,fontSize:24,fontWeight:'700',textAlign:'right',marginTop:6}}>الإشعارات</Text>
        {!user&&<Text style={{color:c.sub,textAlign:'right',marginTop:10}}>سجّل دخولك لعرض الإشعارات</Text>}
        {user&&notifs.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:10}}>لا توجد إشعارات</Text>}
        {user&&notifs.map(n=><BP key={n.id} onPress={()=>markRead(n)} style={{marginTop:10,backgroundColor:n.read?c.head:(c.sel||c.head),borderRadius:18,borderWidth:1,borderColor:c.gold,padding:14}}>
          <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:c.text,fontSize:16,fontWeight:'700'}}>{n.title}</Text>{!n.read&&<View style={{width:9,height:9,borderRadius:5,backgroundColor:'#B3261E'}}/>}</View>
          {!!n.body&&<Text style={{color:c.sub,textAlign:'right',marginTop:6,lineHeight:21}}>{n.body}</Text>}
          <Text style={{color:c.sub,textAlign:'right',marginTop:6,fontSize:11}}>{String(n.created_at||'').slice(0,16).replace('T',' ')}</Text>
        </BP>)}
        <BP onPress={()=>setView('home')} style={{marginTop:20,padding:10,alignItems:'center'}}><Text style={{color:c.green}}>رجوع إلى الرئيسية</Text></BP>
      </ScrollView>}
      {view==='memo'&&<ScrollView contentContainerStyle={{padding:18,paddingBottom:30}}>
        <View style={{backgroundColor:'#1F4D36',borderRadius:24,borderWidth:1.5,borderColor:c.gold,padding:20}}>
          <Text style={{color:'#F3DC8A',fontSize:22,fontWeight:'700',textAlign:'right'}}>حفظك</Text>
          <View style={{flexDirection:'row-reverse',justifyContent:'space-around',marginTop:12}}>
            {[['#1F7A4D',75,100,'ممتاز'],['#E0B53A',50,74,'جيد'],['#E27A2E',25,49,'يحتاج تثبيت'],['#B3261E',0,24,'يحتاج إعادة']].map(([col,lo,hi,label])=>{const n=Object.values(memo.pages||{}).filter(v=>{const q=qOf(v);return q>=lo&&q<=hi;}).length;return <View key={label} style={{alignItems:'center',flex:1}}><View style={{width:16,height:16,borderRadius:8,backgroundColor:col}}/><Text style={{color:'#F3DC8A',fontSize:16,fontWeight:'700',marginTop:4}}>{n}</Text><Text style={{color:'#E9E4D0',fontSize:10,textAlign:'center'}}>{label}</Text></View>;})}
          </View>
          <View style={{flexDirection:'row-reverse',alignItems:'flex-end',justifyContent:'space-between',marginTop:8}}>
            <Text style={{color:'#FFFFFF',fontSize:40,fontWeight:'700'}}>{Math.round(memorizedCount/604*100)+'%'}</Text>
            <Text style={{color:'#E9E4D0',fontSize:14}}>{memorizedCount+' من 604 صفحة'}</Text>
          </View>
        </View>

        <View style={{flexDirection:'row-reverse',marginTop:16,backgroundColor:c.head,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:4}}>
          {[['pages','الصفحات'],['juz','الأجزاء'],['surah','السور']].map(([k,l])=><BP key={k} onPress={()=>{setMTab(k);setMEdit(null);}} style={{flex:1,paddingVertical:10,borderRadius:14,backgroundColor:mTab===k?'#1F4D36':'transparent',alignItems:'center'}}><Text style={{color:mTab===k?'#F3DC8A':c.text,fontWeight:'700'}}>{l}</Text></BP>)}
        </View>

        {mEdit&&mEdit.key&&mEdit.key.startsWith('p')&&renderEditor()}
        {mTab==='pages'&&<View style={{flexDirection:'row-reverse',flexWrap:'wrap',marginTop:14}}>
          {Array.from({length:604},(_,i)=>i+1).map(p=>{const got=!!memo.pages[p];const col=got?qColor(qOf(memo.pages[p])):null;return <BP key={p} onPress={()=>{setMEdit({key:'p'+p,label:'صفحة '+p,list:[p]});setMQ(String(memo.pages[p]?.q??100));}} style={{width:'14.28%',alignItems:'center',paddingVertical:5}}>
            <View style={{width:30,height:30,borderRadius:15,borderWidth:got?0:1.5,borderColor:'#9AA09A',backgroundColor:got?col:'transparent',alignItems:'center',justifyContent:'center'}}>
              {got?<Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'700'}}>{memo.pages[p]?.q??100}</Text>:<Text style={{color:'#9AA09A',fontSize:11}}>{p}</Text>}
            </View></BP>;})}
        </View>}

        {(mTab==='juz'||mTab==='surah')&&<View style={{marginTop:14}}>
          {(mTab==='juz'?(META.j||[]).map(j=>({key:'j'+j.n,label:'الجزء '+j.n,list:juzRange(j.n)})):CH.map(x=>({key:'s'+x.id,label:x.id+'. '+x.n,list:surahRange(x.id)}))).map(row=>{const all=row.list.length>0&&row.list.every(p=>!!memo.pages[p]);const av=avgQ(row.list);const col=av===null?null:qColor(av);return <View key={row.key}>
            <View style={{...cardS,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'}}>
              <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
                <View style={{width:26,height:26,borderRadius:13,borderWidth:all?0:1.5,borderColor:'#9AA09A',backgroundColor:all?col:'transparent',alignItems:'center',justifyContent:'center'}}>{all&&<Text style={{color:'#FFFFFF',fontSize:10,fontWeight:'700'}}>{avgQ}</Text>}</View>
                <Text style={{color:c.text,marginRight:10,fontWeight:'700'}}>{row.label}</Text>
                {av!==null&&<Text style={{color:col,marginRight:8,fontSize:12,fontWeight:'700'}}>{av}</Text>}
              </View>
              <BP onPress={()=>{setMEdit({key:row.key,label:row.label,list:row.list});setMQ(String(av??100));}} style={{width:34,height:34,borderRadius:17,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:20}}>+</Text></BP>
            </View>
            {mEdit&&mEdit.key===row.key&&renderEditor()}
          </View>;})}
        </View>}

        <Text style={{color:c.text,fontSize:17,fontWeight:'700',textAlign:'right',marginTop:24}}>خطتك</Text>
        {!memo.plan&&!mShowPlan&&<BP onPress={()=>setMShowPlan(true)} style={{...primaryB,marginTop:10}}><Text style={{color:'#FFFFFF',fontSize:16}}>+ إضافة خطة</Text></BP>}
        {!memo.plan&&mShowPlan&&<View style={cardS}>
          <View style={{...cardS,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginTop:0}}>
            <Text style={{color:c.text,flex:1,textAlign:'right'}}>كم صفحة تبي تحفظ يومياً</Text>
            <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
              <BP onPress={()=>setMNew(Math.min(20,mNew+1))} style={{width:32,height:32,borderRadius:16,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:18}}>+</Text></BP>
              <Text style={{color:c.text,fontSize:17,marginHorizontal:10,minWidth:20,textAlign:'center'}}>{mNew}</Text>
              <BP onPress={()=>setMNew(Math.max(1,mNew-1))} style={{width:32,height:32,borderRadius:16,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:18}}>−</Text></BP>
            </View>
          </View>
          {renderOffEditor(mOff,setMOff)}
          {renderCalendar(mNew,mOff)}
          <BP onPress={()=>{saveMemo({...memo,plan:{offDays:mOff.offDays,offDates:mOff.offDates,queue:Array.from({length:604},(_,i)=>i+1),dailyNew:mNew,startDay:todayS},assigned:{}});setMShowPlan(false);note('تم تأكيد الخطة');}} style={{...primaryB,marginTop:12}}><Text style={{color:'#FFFFFF',fontSize:16}}>تأكيد الخطة</Text></BP>
        </View>}

        {memo.plan&&<>
          <View style={{...cardS,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
            <Text style={{color:c.text,fontWeight:'700'}}>{'حفظت اليوم: '+memorizedToday+' من '+(memo.plan.dailyNew||1)}</Text>
          </View>
          <View style={cardS}>
            <Text style={{color:c.text,fontSize:15,fontWeight:'700',textAlign:'right'}}>للحفظ اليوم</Text>
            {tasksToday.new.length===0&&<Text style={{color:c.sub,textAlign:'right',marginTop:8}}>{memorizedToday>0?'أكملت حفظ اليوم، بارك الله فيك':'لا توجد صفحات للحفظ'}</Text>}
            {tasksToday.new.map(p=><View key={p} style={{marginTop:12,borderTopWidth:0.5,borderColor:c.gold,paddingTop:10}}>
              <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
                <BP onPress={()=>{setMPlanP(p);setMQ('100');}} hitSlop={8} style={{width:36,height:36,alignItems:'center',justifyContent:'center'}}>
                  <View style={{width:28,height:28,borderRadius:14,borderWidth:memo.pages[p]?0:1.5,borderColor:'#9AA09A',backgroundColor:memo.pages[p]?qColor(memo.pages[p].q):'transparent',alignItems:'center',justifyContent:'center'}}>{memo.pages[p]&&<Text style={{color:'#FFFFFF',fontSize:10,fontWeight:'700'}}>{memo.pages[p].q??100}</Text>}</View>
                </BP>
                <BP onPress={()=>go(p)} style={{flex:1,marginRight:6}}>
                  <Text style={{color:c.text,textAlign:'right'}}>{'صفحة '+p+' • '+pageRangeText(p)}</Text>
                  <Text style={{color:c.sub,textAlign:'right',fontSize:12,marginTop:2}}>اضغط للانتقال إلى الصفحة، والدائرة لتسجيل الحفظ</Text>
                </BP>
              </View>
              {mPlanP===p&&<View style={{marginTop:10}}>
                <Text style={{color:c.sub,textAlign:'right',fontSize:12}}>نسبة الحفظ من 100</Text>
                <TextInput value={mQ} onChangeText={setMQ} keyboardType="number-pad" style={inputS}/>
                <View style={{flexDirection:'row-reverse',marginTop:6}}>
                  <BP onPress={()=>setMPlanP(null)} style={{...ghostB,flex:1,marginLeft:6}}><Text style={{color:c.text}}>إلغاء</Text></BP>
                  <BP onPress={()=>{setMemorized([p],mQ);setMPlanP(null);}} style={{...primaryB,flex:1,marginRight:6}}><Text style={{color:'#FFFFFF'}}>تأكيد الحفظ</Text></BP>
                </View>
              </View>}
            </View>)}
          </View>
          <View style={{...cardS,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
            <Text style={{color:c.text,flex:1,textAlign:'right'}}>كم صفحة تحفظ يومياً</Text>
            <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
              <BP onPress={()=>saveMemo({...memo,plan:{...memo.plan,dailyNew:Math.min(20,(memo.plan.dailyNew||1)+1)},assigned:{}})} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>+</Text></BP>
              <Text style={{color:c.text,marginHorizontal:10,minWidth:16,textAlign:'center'}}>{memo.plan.dailyNew||1}</Text>
              <BP onPress={()=>saveMemo({...memo,plan:{...memo.plan,dailyNew:Math.max(1,(memo.plan.dailyNew||1)-1)},assigned:{}})} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>−</Text></BP>
            </View>
          </View>
          {renderOffEditor(memo.plan,(x)=>saveMemo({...memo,plan:{...memo.plan,...x},assigned:{}}))}
          <View style={{...cardS,marginTop:14}}>
            <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
              <Text style={{color:c.text,fontWeight:'700'}}>تذكير الحفظ</Text>
              <BP onPress={()=>setReminder({...rem,enabled:!rem.enabled})} style={{paddingVertical:6,paddingHorizontal:14,borderRadius:14,backgroundColor:rem.enabled?'#1F4D36':'transparent',borderWidth:1.5,borderColor:c.gold}}><Text style={{color:rem.enabled?'#FFFFFF':c.text}}>{rem.enabled?'مفعّل':'متوقف'}</Text></BP>
            </View>
            <View style={{flexDirection:'row-reverse',justifyContent:'space-around',alignItems:'center',marginTop:12}}>
              <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
                <BP onPress={()=>setReminder({...rem,hour:(rem.hour+1)%24})} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>+</Text></BP>
                <Text style={{color:c.text,fontSize:18,marginHorizontal:10,minWidth:36,textAlign:'center'}}>{String(rem.hour).padStart(2,'0')}</Text>
                <BP onPress={()=>setReminder({...rem,hour:(rem.hour+23)%24})} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>−</Text></BP>
              </View>
              <Text style={{color:c.text,fontSize:18}}>:</Text>
              <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
                <BP onPress={()=>setReminder({...rem,minute:(rem.minute+5)%60})} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>+</Text></BP>
                <Text style={{color:c.text,fontSize:18,marginHorizontal:10,minWidth:36,textAlign:'center'}}>{String(rem.minute).padStart(2,'0')}</Text>
                <BP onPress={()=>setReminder({...rem,minute:(rem.minute+55)%60})} style={{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>−</Text></BP>
              </View>
            </View>
          </View>
          {renderCalendar(memo.plan.dailyNew||1,memo.plan)}
          <BP onPress={()=>saveMemo({...memo,plan:null,assigned:{}})} style={{...dangerB,marginTop:14}}><Text style={{color:'#B3261E'}}>إيقاف الخطة</Text></BP>
        </>}
        <BP onPress={()=>setView('home')} style={{marginTop:20,padding:8}}><Text style={{color:c.green,textAlign:'center'}}>رجوع إلى الرئيسية</Text></BP>
      </ScrollView>}
      {view==='log'&&<ScrollView contentContainerStyle={{padding:20,paddingBottom:28}}>
        <Text style={{color:c.text,fontSize:20,fontWeight:'700',textAlign:'right'}}>سجّل قراءة اليوم</Text>
        <Text style={{color:c.sub,textAlign:'right',marginTop:6}}>اختر اليوم وأدخل الصفحات اللي قرأتها</Text>
        <View style={{marginTop:12}}><Text style={{color:c.sub,textAlign:'right',fontSize:12,marginBottom:6}}>التاريخ</Text><DatePick value={lgDate||dstr(new Date())} onChange={setLgDate} c={c}/></View>
        <View style={{flexDirection:'row-reverse',marginTop:18}}>
          <TextInput value={lgFrom} onChangeText={setLgFrom} keyboardType="number-pad" placeholder="من صفحة" placeholderTextColor={c.sub} style={{flex:1,marginLeft:8,borderWidth:1,borderColor:c.gold,borderRadius:12,padding:12,color:c.text,textAlign:'center'}}/>
          <TextInput value={lgTo} onChangeText={setLgTo} keyboardType="number-pad" placeholder="إلى صفحة" placeholderTextColor={c.sub} style={{flex:1,marginRight:8,borderWidth:1,borderColor:c.gold,borderRadius:12,padding:12,color:c.text,textAlign:'center'}}/>
        </View>
        <BP onPress={()=>{setLgFrom(String(page));setLgTo(String(page));}} style={{marginTop:10}}><Text style={{color:c.green,textAlign:'right'}}>{'استخدم الصفحة الحالية ('+page+')'}</Text></BP>
        <View style={{marginTop:22,backgroundColor:c.head,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:14,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{color:c.text,fontSize:16}}>هدف اليوم (صفحات)</Text>
          <View style={{flexDirection:'row-reverse',alignItems:'center'}}>
            <BP onPress={()=>changeGoal(goal+1)} style={{width:36,height:36,borderRadius:18,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:20}}>+</Text></BP>
            <Text style={{color:c.text,fontSize:18,marginHorizontal:14,minWidth:24,textAlign:'center'}}>{goal}</Text>
            <BP onPress={()=>changeGoal(goal-1)} style={{width:36,height:36,borderRadius:18,borderWidth:1.5,borderColor:c.gold,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text,fontSize:20}}>−</Text></BP>
          </View>
        </View>
        <BP onPress={saveRead} style={{marginTop:20,backgroundColor:c.green,borderRadius:14,paddingVertical:14,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:17}}>حفظ</Text></BP>
        {todayLog.length>0&&<View style={{marginTop:24}}><Text style={{color:c.text,fontSize:16,fontWeight:'700',textAlign:'right'}}>قرأت اليوم</Text>{todayLog.map((x,i)=><Text key={i} style={{color:c.sub,textAlign:'right',marginTop:6}}>{'من صفحة '+x.from+' إلى '+x.to}</Text>)}</View>}
        <BP onPress={()=>setView('home')} style={{marginTop:20,padding:8}}><Text style={{color:c.green,textAlign:'center'}}>رجوع</Text></BP>
      </ScrollView>}
      {recPick&&<RecPicker title={recPick.title} items={recPick.items} c={c} onClose={()=>setRecPick(null)} onGo={(p)=>go(p)}/>}
      
      {needProfile&&<Modal visible transparent animationType="fade" onRequestClose={()=>{}}>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.55)',justifyContent:'center',padding:24}}>
          <View style={{backgroundColor:c.page,borderRadius:20,borderWidth:1.5,borderColor:c.gold,padding:20}}>
            <Text style={{color:c.text,fontSize:18,fontWeight:'700',textAlign:'right'}}>أهلاً بك في قُرّاء</Text>
            <Text style={{color:c.sub,textAlign:'right',marginTop:6,lineHeight:22}}>أدخل اسمك وتاريخ ميلادك، ويظهر الاسم على تسجيلاتك ويجب أن يكون فريداً</Text>
            <TextInput value={nameInput} onChangeText={setNameInput} placeholder="الاسم" placeholderTextColor={c.sub} autoCapitalize="none" style={{borderWidth:1,borderColor:c.gold,borderRadius:12,padding:10,color:c.text,textAlign:'right',marginTop:12}}/>
            <DatePick value={ageInput} onChange={setAgeInput} c={c}/>
            <BP onPress={saveMyProfile} style={{marginTop:14,backgroundColor:'#1F4D36',borderRadius:12,paddingVertical:12,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontSize:16}}>حفظ</Text></BP>
            <BP onPress={()=>signOut().catch(()=>{})} style={{marginTop:10,alignItems:'center'}}><Text style={{color:'#B3261E'}}>تسجيل الخروج</Text></BP>
          </View>
        </View>
      </Modal>}
      {recPhase!=='idle'&&!(view==='rec'||recOpen)&&<View style={{position:'absolute',left:14,right:14,bottom:104,zIndex:70,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',backgroundColor:c.page,borderRadius:18,borderWidth:1.5,borderColor:c.gold,paddingVertical:10,paddingHorizontal:14}}>
        <BP onPress={()=>{setRecOpen(true);}}><Text style={{color:c.text,fontWeight:'700'}}>{'● تسجيل '+fmtMs(recDur)}</Text></BP>
        <View style={{flexDirection:'row-reverse'}}>
          <BP onPress={()=>recPhase==='rec'?recCtrl.current.pause&&recCtrl.current.pause():recCtrl.current.resume&&recCtrl.current.resume()} style={{marginLeft:12}}><Ionicons name={recPhase==='rec'?'pause':'play'} size={22} color={c.green}/></BP>
          <BP onPress={()=>recCtrl.current.finish&&recCtrl.current.finish()}><Ionicons name="stop" size={22} color="#B3261E"/></BP>
        </View>
      </View>}
      {view==='pub'&&pubUser&&<PublicProfile userId={pubUser.id} pubName={pubUser.name} c={c} note={note} CH={CH} onBack={()=>setView('com')}/>}
      {view==='reqs'&&<RequestsScreen c={c} note={note} CH={CH} mode={reqMode}/>}
      {view==='rec'&&<RecScreen compact={false} onOpenFull={()=>setView('rec')} c={c} note={note} CH={CH} prefill={recPrefill} readerName={myName||'أنا'} ctrl={recCtrl} onStatus={(p,d)=>{setRecPhase(p);setRecDur(d);}} initialPhase={recPhase} initialDur={recDur} editingP={recEditing} setEditingP={setRecEditing}/>}
      {!mush&&view!=='rec'&&view!=='streak'&&view!=='home'&&view!=='account'&&view!=='log'&&view!=='khatma'&&view!=='com'&&view!=='comd'&&view!=='grp'&&view!=='more'&&view!=='memo'&&view!=='notifs'&&view!=='pub'&&view!=='reqs'&&<View style={{flex:1,alignItems:'center',justifyContent:'center',padding:30}}>
        <Ionicons name="construct-outline" size={44} color={c.gold}/><Text style={{color:c.text,fontSize:18,marginTop:12}}>{NAMES[view]}</Text>
        <Text style={{color:c.sub,marginTop:6,textAlign:'center'}}>هذا القسم قيد البناء وسيُضاف لاحقاً</Text></View>}
    </View>
    <View pointerEvents={show?'auto':'none'} style={{height:84+insets.bottom,opacity:show?1:0}}>
      <View onLayout={e=>setBarW(e.nativeEvent.layout.width)} style={{position:'absolute',left:12,right:12,bottom:8+insets.bottom,height:62,borderRadius:31,borderWidth:1.5,borderColor:c.gold,backgroundColor:c.page,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-around',elevation:6}}>
          {barW>0&&<Animated.View pointerEvents="none" style={{position:'absolute',top:9,width:64,height:44,borderRadius:22,backgroundColor:c.head,borderWidth:1.5,borderColor:c.green,left:tabX,opacity:tabOp}}/>}
        <Tab k="home" l="الرئيسية" ic="home-outline"/><Tab k="m" l="المصحف" ic="book-outline" v="m"/><View style={{width:62}}/><Tab k="com" l="المجتمعات" ic="people-outline"/><Tab k="more" l="المزيد" ic="ellipsis-horizontal"/></View>
      {recPhase==='rec'&&<Animated.View pointerEvents="none" style={{position:'absolute',alignSelf:'center',top:-4,width:70,height:70,borderRadius:35,borderWidth:2,borderColor:'#B3261E',opacity:pulseOp,transform:[{scale:pulseSc}]}}/>}
      <BP onPress={()=>{if(recPhase==='idle')setRecPrefill(null);setView('rec');}} onLongPress={()=>{if(view!=='m')return;if(recPhase==='idle')setRecPrefill(null);setRecOpen(true);}} delayLongPress={350} style={{position:'absolute',alignSelf:'center',top:0,width:62,height:62,borderRadius:recPhase==='idle'?31:12,backgroundColor:c.band,borderWidth:3,borderColor:recPhase!=='idle'?'#B3261E':(view==='rec'||view==='voice')?'#4CAF73':c.gold,alignItems:'center',justifyContent:'center',elevation:8}}>
        {recPhase==="idle"?<Ionicons name="mic" size={30} color="#fff"/>:<View style={{width:22,height:22,borderRadius:4,backgroundColor:"#B3261E"}}/>}</BP></View>
    {!!toast&&<FadeIn style={{position:'absolute',bottom:100,left:24,right:24,alignItems:'center'}}><View style={{backgroundColor:'#222',paddingVertical:12,paddingHorizontal:18,borderRadius:10,maxWidth:'100%'}}><Text style={{color:'#fff',textAlign:'center'}}>{toast}</Text></View></FadeIn>}

    <Modal visible={menu} transparent animationType="fade" onRequestClose={()=>setMenu(false)}>
      <BP style={[L,{flex:1,backgroundColor:'rgba(0,0,0,0.4)'}]} onPress={()=>setMenu(false)}>
        <View style={{position:'absolute',left:12,top:(StatusBar.currentHeight||30)+104,width:'78%',backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,paddingHorizontal:14,paddingVertical:6,elevation:10}}>
          <Item ic="search" t="البحث" sub="البحث عن آية أو كلمة" f={()=>setView('s')}/>
          <Item ic="bookmark-outline" t="إضافة علامة مرجعية" sub="حفظ موضع القراءة الحالي" f={()=>{setView('m');togglePage();}}/>
          <Item ic="bookmarks-outline" t="علاماتي المرجعية" sub="عرض العلامات المحفوظة" f={()=>setView('b')}/>
          <Item ic={memo.pages[page]?'close-circle-outline':'school-outline'} t={memo.pages[page]?'إلغاء حفظ الصفحة':'تم حفظ الصفحة'} sub={memo.pages[page]?'حذف هذه الصفحة من المحفوظ':'تسجيل حفظ هذه الصفحة وجودتها'} f={()=>{if(memo.pages[page]){unmemorize([page]);}else{setMemoPgQ('100');setMemoPgOpen(true);}}}/>
          <Item ic="resize-outline" t="تحديد نطاق" sub="اضغط الآية الأولى ثم الأخيرة" f={()=>{setRngPick(true);setRngStart(null);setRngEnd(null);note('اضغط الآية الأولى');}}/>
          <Item ic="share-social-outline" t="مشاركة الصفحة" sub="صورة الصفحة مع السورة والجزء" f={()=>pageFlow(page,'سورة '+SN(sn)+' · الجزء '+cj+' · الصفحة '+page)}/>
        </View></BP></Modal>

    <Modal visible={memoPgOpen} transparent animationType="fade" onRequestClose={()=>setMemoPgOpen(false)}>
      <BP style={[L,{flex:1,backgroundColor:'rgba(0,0,0,0.4)',justifyContent:'center',padding:24}]} onPress={()=>setMemoPgOpen(false)}>
        <BP onPress={()=>{}} style={{backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,padding:18}}>
          <Text style={{color:c.text,fontWeight:'700',textAlign:'right',fontSize:16}}>{'تسجيل حفظ الصفحة '+page}</Text>
          <Text style={{color:c.sub,textAlign:'right',marginTop:6,fontSize:12}}>جودة الحفظ من 100</Text>
          <TextInput value={memoPgQ} onChangeText={setMemoPgQ} keyboardType="number-pad" style={inputS}/>
          <View style={{flexDirection:'row-reverse',marginTop:8}}>
            <BP onPress={()=>setMemoPgOpen(false)} style={{...ghostB,flex:1,marginLeft:6}}><Text style={{color:c.text}}>إلغاء</Text></BP>
            <BP onPress={()=>{setMemorized([page],memoPgQ);setMemoPgOpen(false);}} style={{...primaryB,flex:1,marginRight:6}}><Text style={{color:'#FFFFFF'}}>حفظ</Text></BP>
          </View>
        </BP>
      </BP>
    </Modal>



    <Modal visible={pick==='juz'||pick==='surah'} transparent animationType="slide" onRequestClose={()=>setPick(null)}>
      <View style={[L,{flex:1,backgroundColor:c.bg,paddingTop:StatusBar.currentHeight||30}]}>
        <BP onPress={()=>setPick(null)} style={{padding:14}}><Ionicons name="close" size={26} color={c.text}/></BP>
        <FlatList data={pick==='juz'?META.j:CH} keyExtractor={y=>''+(y.n&&pick==='juz'?y.n:y.id)} renderItem={({item})=>
          <BP onPress={()=>{setPick(null);go(item.p);}} style={{flexDirection:'row-reverse',justifyContent:'space-between',padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
            <Text style={{color:c.text,fontSize:17}}>{pick==='juz'?'الجزء '+item.n:item.id+'. '+item.n}</Text>
            <Text style={{color:c.sub}}>{pick==='juz'?CH[item.s-1].n+' · آية '+item.a+' · ص '+item.p:item.v+' آية · ص '+item.p}</Text>
            {pick==='surah'&&allRecs.some(x=>x.surah===item.id)&&<BP hitSlop={10} onPress={()=>setRecPick({title:'تسجيلات سورة '+item.n,items:allRecs.filter(x=>x.surah===item.id)})}><Ionicons name="play-circle-outline" size={28} color={c.green}/></BP>}
          </BP>}/></View></Modal>

    <Modal visible={pick==='page'} transparent animationType="fade" onRequestClose={()=>setPick(null)}>
      <BP style={[L,{flex:1,backgroundColor:'rgba(0,0,0,0.4)',justifyContent:'center',padding:30}]} onPress={()=>setPick(null)}>
        <BP style={{backgroundColor:c.page,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:16}}>
          <Text style={{color:c.text,textAlign:'right',fontSize:16}}>الانتقال إلى صفحة (1 – 604)</Text>
          <TextInput value={pin} onChangeText={setPin} keyboardType="number-pad" autoFocus style={{marginVertical:12,padding:10,borderWidth:1,borderColor:c.gold,borderRadius:10,color:c.text,textAlign:'center',fontSize:20}}/>
          <Btn l="انتقال" f={()=>{const n=parseInt(pin,10);if(n>=1&&n<=604){setPick(null);go(n);}else note('أدخل رقماً من 1 إلى 604');}}/>
          {allRecs.length>0&&<Text style={{color:c.text,textAlign:'right',fontSize:15,marginTop:14,marginBottom:6}}>الصفحات المسجّلة</Text>}
          <ScrollView style={{maxHeight:300}} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
            {Array.from(new Set(allRecs.flatMap(recPagesOf))).sort((a,b)=>a-b).map(pg=><View key={pg} style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',paddingVertical:8,borderBottomWidth:0.5,borderColor:c.sub}}>
              <BP onPress={()=>{setPick(null);go(pg);}}><Text style={{color:c.text,fontSize:16}}>{'صفحة '+pg}</Text></BP>
              <BP hitSlop={10} onPress={()=>setRecPick({title:'تسجيلات صفحة '+pg,items:allRecs.filter(x=>recPagesOf(x).includes(pg))})}><Ionicons name="play-circle-outline" size={28} color={c.green}/></BP>
            </View>)}
          </ScrollView>
        </BP></BP></Modal>

    <Modal visible={!!choice} transparent animationType="fade" onRequestClose={()=>setChoice(null)}>
      <BP onPress={()=>setChoice(null)} style={{flex:1,backgroundColor:'#0007',justifyContent:'center',padding:30}}>
        <BP onPress={()=>{}} style={{backgroundColor:c.page,borderWidth:1.5,borderColor:c.gold,borderRadius:16,padding:16}}>
          <Text style={{color:c.text,textAlign:'center',fontSize:18}}>{choice?choice.title:''}</Text>
          {choice&&choice.opts.map((op,i)=><BP key={i} onPress={op.f} style={{borderWidth:1,borderColor:c.gold,borderRadius:12,padding:12,marginTop:10}}><Text style={{color:c.text,textAlign:'center',fontSize:16}}>{op.l}</Text></BP>)}
        </BP>
      </BP>
    </Modal>
    {!!rngStart&&!!rngEnd&&<View style={{position:'absolute',left:10,right:10,bottom:20,backgroundColor:c.page,borderWidth:1.5,borderColor:c.gold,borderRadius:16,padding:12,alignItems:'center'}}>
      <Text style={{color:c.text,marginBottom:4}}>{'عدد الآيات: '+rangeList().length}</Text>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-around',alignSelf:'stretch'}}>
        <Btn ic="copy-outline" l="نسخ" f={()=>copyFlow(rangeList())}/><Btn ic="share-social-outline" l="مشاركة" f={()=>shareFlow(rangeList())}/><Btn ic="image-outline" l="صورة" f={()=>imgFlow(rangeList())}/><Btn l="إلغاء" f={()=>{setRngStart(null);setRngEnd(null);}}/></View></View>}
    {!!shot&&<View collapsable={false} ref={shotRef} style={{position:'absolute',left:-5000,top:0}}>{shot.kh?<KhatmaCard d={shot.kh}/>:shot.p?<PageCard p={shot.p}/>:shot.list?<MultiCard list={shot.list} wi={shot.tr}/>:<ShareCard o={shot.o} wi={shot.tr}/>}</View>}

    <Modal visible={!!o&&view==='m'} transparent animationType="slide" onRequestClose={()=>{setSel(null);}}>
      <View style={[L,{flex:1}]}><BP style={{flex:1}} onPress={()=>setSel(null)}/>
      {!!o&&<View style={{backgroundColor:c.page,borderTopWidth:2,borderColor:c.gold,maxHeight:'60%',padding:14}}>
        <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:c.sub,textAlign:'right'}}>{CH[o.s-1].n} · آية {o.a}</Text><View style={{flexDirection:'row-reverse'}}><BP onPress={()=>setSel(null)} hitSlop={10}><Text style={{color:c.green,fontSize:15}}>إغلاق</Text></BP><BP onPress={()=>{setSel(null);setHl(null);}} hitSlop={10} style={{marginRight:18}}><Text style={{color:c.sub,fontSize:15}}>إزالة التحديد</Text></BP></View></View>
        <FlatList data={[0]} keyExtractor={()=>'k'} renderItem={()=><View><Text style={{fontFamily:'Hafs',fontSize:24,color:c.text,textAlign:'right',marginVertical:8}}>{o.t}</Text>
          <Text style={{color:c.sub,fontSize:15,textAlign:'left'}}>{TR[key]}</Text><Text style={{color:c.sub,fontSize:11,textAlign:'left',marginTop:4}}>Translation: Pickthall</Text></View>}/>
        <View style={{flexDirection:'row-reverse',justifyContent:'space-around'}}>
          <Btn ic="copy-outline" l="نسخ" f={()=>{closeSheet();copyFlow([o]);}}/><Btn ic="share-social-outline" l="مشاركة" f={()=>{closeSheet();shareFlow([o]);}}/><Btn ic="image-outline" l="صورة" f={()=>{closeSheet();imgFlow([o]);}}/><Btn ic="resize-outline" l="نطاق" f={()=>{setRngStart({s:o.s,a:o.a});setRngEnd(null);closeSheet();note('اضغط رقم الآية الأخيرة');}}/><Btn ic="headset-outline" l="استمع" f={()=>{setRecPick({title:'تسجيلات الآية '+o.a,items:allRecs.filter(x=>x.surah===o.s&&o.a>=x.fromAyah&&o.a<=x.toAyah)});closeSheet();}}/><Btn ic="bookmark-outline" l="علامة" f={()=>{saveMarks([...marks,{page:o.p,s:o.s,a:o.a,t:CH[o.s-1].n,time:Date.now()}]);note('أُضيفت العلامة');}}/></View></View>}</View>
    </Modal>
  {recOpen&&view==='m'&&!recEditing&&<View pointerEvents="box-none" style={{position:'absolute',left:10,right:10,bottom:100,zIndex:1000,elevation:30}}><RecScreen compact onClose={()=>setRecOpen(false)} onOpenFull={()=>setView('rec')} c={c} note={note} CH={CH} prefill={recPrefill} readerName={myName||'أنا'} ctrl={recCtrl} onStatus={(p,d)=>{setRecPhase(p);setRecDur(d);}} initialPhase={recPhase} initialDur={recDur} editingP={recEditing} setEditingP={setRecEditing}/></View>}
  </Animated.View>;
}

export default function App(){
  return <SafeAreaProvider><AppInner/></SafeAreaProvider>;
}
