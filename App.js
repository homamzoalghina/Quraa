import React,{useState,useEffect,useMemo,useRef} from 'react';
import {View,Text,FlatList,Pressable,Modal,ScrollView,TextInput,useWindowDimensions,useColorScheme,StatusBar,Share,PanResponder,I18nManager,Animated} from 'react-native';
import {useFonts,loadAsync} from 'expo-font';
import FONTS from './fontmap';
import {Ionicons} from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PAGES from './pages.json';
import META from './chapters.json';
import TR from './trans.json';

I18nManager.allowRTL(false);I18nManager.forceRTL(false);
const L={direction:'ltr'};
const CH=META.c, MARK=/^[٠-٩]+$/;
const norm=s=>s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const AY=new Map();
PAGES.forEach((pg,i)=>pg.forEach(l=>l.k==='a'&&l.w.forEach(([t,s,a])=>{
  const k=s+':'+a;let o=AY.get(k);if(!o){o={s,a,p:i+1,t:''};AY.set(k,o);}
  if(!MARK.test(t))o.t+=(o.t?' ':'')+t;})));
const AYL=[...AY.values()];
const NAMES={voice:'قرآني بصوتي',home:'الرئيسية',rec:'التسجيل',com:'المجتمعات',more:'المزيد',s:'البحث',b:'علاماتي المرجعية'};

function Line({l,fs,lh,sel,onTap,c,v1,p}){
  const [aw,setAw]=useState(0),[ws,setWs]=useState({});
  const n=l.w.length,base=v1?0:fs*0.06,got=Object.keys(ws).length===n;
  const nw=got?Object.values(ws).reduce((a,b)=>a+b,0)+base*(n-1):0;
  let sc=1,right=0;
  if(aw&&got){sc=nw>aw?aw/nw:(l.c?1:Math.min(aw/nw,1.3));right=(aw-nw*sc)/2;}
  return <View style={{height:lh}} onLayout={e=>setAw(e.nativeEvent.layout.width)}>
    <View style={{position:'absolute',top:0,right,width:3000,height:lh,flexDirection:'row-reverse',alignItems:'center',opacity:aw&&got?1:0,transform:[{scale:sc}],transformOrigin:'right center'}}>
      {l.w.map(([t,s,a,g],j)=>{
        const on=sel&&sel.s===s&&sel.a===a;
        return <Pressable key={j} onLayout={e=>{const x=e.nativeEvent.layout.width;setWs(o=>o[j]===x?o:{...o,[j]:x});}} onPress={()=>onTap(s,a)} style={{marginLeft:j<n-1?base:0}}>
          <Text style={v1?{fontFamily:'p'+p,fontSize:fs,lineHeight:lh,includeFontPadding:false,color:c.text,backgroundColor:on?c.sel:'transparent'}:{fontFamily:'Hafs',fontSize:fs,lineHeight:fs*1.9,paddingHorizontal:fs*0.14,paddingVertical:fs*0.12,includeFontPadding:true,color:MARK.test(t)?c.gold:c.text,backgroundColor:on?c.sel:'transparent'}}>{v1?g:t}</Text></Pressable>;})}
    </View></View>;}

function Pg({p,w,h,sel,onTap,c,v1}){
  const fs=v1?(w-45)/14.4:Math.max(12,Math.min((w-45)/16.1,h/(15*1.85),34)),lh=v1?Math.min(fs*1.85,h/15.4):fs*1.85;
  return <ScrollView contentContainerStyle={{paddingBottom:16}}>
    <View style={{margin:10,borderWidth:2,borderColor:c.gold,padding:3,backgroundColor:c.page}}>
      <View style={{borderWidth:1.5,borderColor:c.green,padding:6}}>
      {PAGES[p-1].map((l,i)=>{
        if(l.k==='s')return <View key={i} style={{height:lh,borderWidth:1.5,borderColor:c.gold,backgroundColor:c.band,borderRadius:12,justifyContent:'center',marginVertical:2}}>
          <Text style={{textAlign:'center',fontFamily:'Hafs',fontSize:fs*1.1,color:'#F3DC8A'}}>سورة {CH[l.n-1].n}</Text></View>;
        if(l.k==='b')return <View key={i} style={{height:lh,justifyContent:'center'}}>
          <Text style={{textAlign:'center',fontFamily:'Hafs',fontSize:fs,color:c.text}}>{META.bas}</Text></View>;
        return <Line key={i+(v1?'v':'h')} l={l} fs={fs} lh={lh} sel={sel} onTap={onTap} c={c} v1={v1} p={p}/>;})}
      </View>
    </View>
    <Text style={{textAlign:'center',color:c.sub}}>{p}</Text>
  </ScrollView>;}

export default function App(){
  const [ok]=useFonts({Hafs:require('./Hafs.ttf')});
  const dark=useColorScheme()==='dark',{width,height}=useWindowDimensions();
  const c=dark?{bg:'#10130F',page:'#171B16',head:'#1F2A1F',band:'#1F4D36',text:'#EDEADF',sub:'#9A9A8E',green:'#8FD0A0',gold:'#D9B34A',sel:'#3A4A2A',bar:'#0B3B25'}
              :{bg:'#FBF8EF',page:'#FFFDF7',head:'#EAF3DE',band:'#0F5132',text:'#1B1B18',sub:'#6B6B60',green:'#0F5132',gold:'#B8901F',sel:'#F6E7B0',bar:'#0F5132'};
  const [view,setView]=useState('m'),[page,setPage]=useState(1),[sel,setSel]=useState(null),[marks,setMarks]=useState([]),[q,setQ]=useState(''),[ready,setReady]=useState(false),[toast,setToast]=useState('');
  const [menu,setMenu]=useState(false),[fab,setFab]=useState(false),[pick,setPick]=useState(null),[pin,setPin]=useState('');
  const api=useRef({}),loaded=useRef({}),[fv,setFv]=useState(0),fl=loaded.current;
  useEffect(()=>{[page-1,page,page+1].forEach(async p=>{if(p<1||p>604||!FONTS[p]||fl[p])return;fl[p]=1;try{await loadAsync({['p'+p]:FONTS[p]});fl[p]=2;setFv(n=>n+1);}catch(e){fl[p]=0;}});},[page]);
  useEffect(()=>{(async()=>{
    try{const p=await AsyncStorage.getItem('last');if(p)setPage(+p);const m=await AsyncStorage.getItem('marks');if(m)setMarks(JSON.parse(m));}catch(e){}
    setReady(true);})();},[]);
  const saveMarks=m=>{setMarks(m);AsyncStorage.setItem('marks',JSON.stringify(m)).catch(()=>{});};
  const go=(p,s)=>{p=Math.max(1,Math.min(604,p));setPage(p);setSel(s||null);setView('m');AsyncStorage.setItem('last',''+p).catch(()=>{});};
  const note=m=>{setToast(m);setTimeout(()=>setToast(''),1600);};
  const x=useRef(new Animated.Value(0)).current;
  api.current={page,go,w:width};
  const fin=(to,d)=>{const a=api.current;Animated.timing(x,{toValue:to,duration:200,useNativeDriver:true}).start(()=>{a.go(a.page+d);requestAnimationFrame(()=>x.setValue(0));});};
  const back=()=>Animated.spring(x,{toValue:0,useNativeDriver:true}).start();
  const pan=useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture:(e,g)=>Math.abs(g.dx)>8&&Math.abs(g.dx)>Math.abs(g.dy)*1.2,
    onPanResponderTerminationRequest:()=>false,
    onPanResponderMove:(e,g)=>{const a=api.current;x.setValue((g.dx>0&&a.page>=604)||(g.dx<0&&a.page<=1)?g.dx*0.25:g.dx);},
    onPanResponderRelease:(e,g)=>{const a=api.current,W=a.w;
      if((g.dx>W*0.18||g.vx>0.4)&&g.dx>0&&a.page<604)fin(W,1);
      else if((g.dx<-W*0.18||g.vx<-0.4)&&g.dx<0&&a.page>1)fin(-W,-1);
      else back();},
    onPanResponderTerminate:()=>back()})).current;
  const first=PAGES[page-1].find(l=>l.k==='a'),sn=first?first.w[0][1]:PAGES[page-1][0].n;
  const cj=META.j.filter(x=>x.p<=page).length||1;
  const pm=marks.find(m=>m.page===page&&!m.a);
  const togglePage=()=>{saveMarks(pm?marks.filter(m=>m!==pm):[...marks,{page,t:'سورة '+CH[sn-1].n,time:Date.now()}]);note(pm?'أُزيلت العلامة':'أُضيفت العلامة');};
  const res=useMemo(()=>{const n=norm(q.trim());if(n.length<2)return[];const r=[];for(const o of AYL){if(norm(o.t).includes(n)){r.push(o);if(r.length>=50)break;}}return r;},[q]);
  if(!ok||!ready)return <View style={{flex:1,backgroundColor:c.bg}}/>;
  const o=sel&&AY.get(sel.s+':'+sel.a),key=sel&&sel.s+':'+sel.a;
  const txt=o&&o.t+' ﴿'+o.a+'﴾ ['+CH[o.s-1].n+' '+o.a+']';
  const mush=view==='m'||view==='s'||view==='b';
  const Chip=({l,f,off})=><Pressable onPress={f} style={{flexDirection:'row-reverse',alignItems:'center',backgroundColor:c.head,borderRadius:16,borderWidth:0.5,borderColor:c.gold,paddingVertical:7,paddingHorizontal:12,opacity:off?0.5:1}}>
    <Text style={{color:c.green,fontSize:14,marginLeft:4}}>{l}</Text><Ionicons name="chevron-down" size={14} color={c.green}/></Pressable>;
  const Tab=({k,l,ic,v})=>{const on=(v||k)===view||(k==='m'&&mush);
    return <Pressable onPress={()=>setView(v||k)} style={{alignItems:'center',width:64,paddingVertical:4,borderRadius:16,borderWidth:1.5,borderColor:on?c.green:'transparent',backgroundColor:on?c.head:'transparent'}}>
    <Ionicons name={ic} size={22} color={on?c.green:c.sub}/>
    <Text style={{fontSize:11,color:on?c.green:c.sub}}>{l}</Text></Pressable>;};
  const Item=({ic,t,sub,f})=><Pressable onPress={()=>{setMenu(false);f();}} style={{flexDirection:'row-reverse',alignItems:'center',paddingVertical:10}}>
    <View style={{width:42,height:42,borderRadius:21,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name={ic} size={20} color="#F3DC8A"/></View>
    <View style={{flex:1,marginHorizontal:10}}><Text style={{color:c.text,fontSize:16,textAlign:'right'}}>{t}</Text><Text style={{color:c.sub,fontSize:12,textAlign:'right'}}>{sub}</Text></View>
    <Ionicons name="chevron-back" size={18} color={c.sub}/></Pressable>;
  const Btn=({l,f})=><Pressable onPress={f} style={{padding:10}}><Text style={{color:c.green,fontSize:15}}>{l}</Text></Pressable>;
  return <View style={[L,{flex:1,backgroundColor:c.bg,paddingTop:StatusBar.currentHeight||30}]}>
    <StatusBar barStyle="light-content"/>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14,paddingVertical:12,backgroundColor:c.bar}}>
      <Pressable onPress={()=>setMenu(true)} hitSlop={10}><Ionicons name="menu" size={28} color="#fff"/></Pressable>
      <Text style={{color:'#E8C766',fontSize:22,fontFamily:'Hafs'}}>{view==='m'?'قُرّاء':NAMES[view]}</Text>
      {view==='m'?<Pressable onPress={togglePage} hitSlop={10}><Ionicons name={pm?'bookmark':'bookmark-outline'} size={26} color="#E8C766"/></Pressable>:<View style={{width:28}}/>}
    </View>
    {view==='m'&&<View style={{flexDirection:'row-reverse',justifyContent:'space-around',padding:8,backgroundColor:c.page,borderBottomWidth:0.5,borderColor:c.gold}}>
      <Chip l={'الصفحة '+page} f={()=>{setPin('');setPick('page');}}/>
      <Chip l={'سورة '+CH[sn-1].n} f={()=>setPick('surah')}/>
      <Chip l={'الجزء '+cj} f={()=>setPick('juz')}/>
    </View>}
    <View style={{flex:1,overflow:'hidden'}} {...(view==='m'?pan.panHandlers:{})}>
      {view==='m'&&<Animated.View style={{flex:1,transform:[{translateX:x}]}}>
        {[page+1,page,page-1].filter(p=>p>=1&&p<=604).map(p=><View key={p} style={{position:'absolute',top:0,bottom:0,width,left:(page-p)*width}}>
          <Pg p={p} v1={fl[p]===2} w={width} h={height-270} sel={sel&&AY.get(sel.s+':'+sel.a).p===p?sel:null} onTap={(s,a)=>setSel({s,a})} c={c}/></View>)}
      </Animated.View>}
      {view==='s'&&<View style={{flex:1}}>
        <TextInput value={q} onChangeText={setQ} placeholder="ابحث بكلمة أو عبارة" placeholderTextColor={c.sub} style={{margin:12,padding:10,borderWidth:1,borderColor:c.gold,borderRadius:10,color:c.text,textAlign:'right',fontSize:16}}/>
        <FlatList data={res} keyExtractor={x=>x.s+':'+x.a} ListEmptyComponent={q.trim().length>1?<Text style={{color:c.sub,textAlign:'center',margin:20}}>لا توجد نتائج</Text>:null}
          renderItem={({item})=><Pressable onPress={()=>go(item.p,{s:item.s,a:item.a})} style={{padding:12,borderBottomWidth:0.5,borderColor:c.sub}}>
            <Text style={{fontFamily:'Hafs',fontSize:20,color:c.text,textAlign:'right'}} numberOfLines={2}>{item.t}</Text>
            <Text style={{color:c.sub,textAlign:'right'}}>{CH[item.s-1].n} · آية {item.a} · صفحة {item.p}</Text></Pressable>}/></View>}
      {view==='b'&&<FlatList data={marks} keyExtractor={x=>''+x.time} ListEmptyComponent={<Text style={{color:c.sub,textAlign:'center',margin:20}}>لا توجد علامات بعد</Text>}
        renderItem={({item})=><Pressable onPress={()=>go(item.page,item.a?{s:item.s,a:item.a}:null)} onLongPress={()=>{saveMarks(marks.filter(m=>m!==item));note('حُذفت العلامة');}} style={{padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
          <Text style={{color:c.text,fontSize:16,textAlign:'right'}}>{item.t}{item.a?' · آية '+item.a:''} · صفحة {item.page}</Text></Pressable>}/>}
      {!mush&&<View style={{flex:1,alignItems:'center',justifyContent:'center',padding:30}}>
        <Ionicons name="construct-outline" size={44} color={c.gold}/>
        <Text style={{color:c.text,fontSize:18,marginTop:12}}>{NAMES[view]}</Text>
        <Text style={{color:c.sub,marginTop:6,textAlign:'center'}}>هذا القسم قيد البناء وسيُضاف لاحقاً</Text></View>}
    </View>
    <View style={{height:84}}>
      <View style={{position:'absolute',left:12,right:12,bottom:8,height:62,borderRadius:31,borderWidth:1.5,borderColor:c.gold,backgroundColor:c.page,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-around',elevation:6}}>
        <Tab k="home" l="الرئيسية" ic="home-outline"/><Tab k="m" l="المصحف" ic="book-outline" v="m"/>
        <View style={{width:62}}/><Tab k="com" l="المجتمعات" ic="people-outline"/><Tab k="more" l="المزيد" ic="ellipsis-horizontal"/></View>
      <Pressable onPress={()=>setView('rec')} onLongPress={()=>setFab(true)} delayLongPress={2000} style={{position:'absolute',alignSelf:'center',top:0,width:62,height:62,borderRadius:31,backgroundColor:c.band,borderWidth:3,borderColor:(view==='rec'||view==='voice')?'#4CAF73':c.gold,alignItems:'center',justifyContent:'center',elevation:8}}>
        <Ionicons name="mic" size={30} color="#fff"/></Pressable>
    </View>
    {!!toast&&<View style={{position:'absolute',bottom:100,alignSelf:'center',backgroundColor:'#222',padding:10,borderRadius:8}}><Text style={{color:'#fff'}}>{toast}</Text></View>}

    <Modal visible={menu} transparent animationType="fade" onRequestClose={()=>setMenu(false)}>
      <Pressable style={[L,{flex:1,backgroundColor:'rgba(0,0,0,0.4)'}]} onPress={()=>setMenu(false)}>
        <View style={{position:'absolute',left:12,top:(StatusBar.currentHeight||30)+52,width:'78%',backgroundColor:c.page,borderRadius:18,borderWidth:1,borderColor:c.gold,paddingHorizontal:14,paddingVertical:6,elevation:10}}>
          <Item ic="search" t="البحث" sub="البحث عن آية أو كلمة" f={()=>setView('s')}/>
          <Item ic="bookmark-outline" t="إضافة علامة مرجعية" sub="حفظ موضع القراءة الحالي" f={()=>{setView('m');togglePage();}}/>
          <Item ic="bookmarks-outline" t="علاماتي المرجعية" sub="عرض العلامات المحفوظة" f={()=>setView('b')}/>
        </View></Pressable></Modal>

    <Modal visible={pick==='juz'} transparent animationType="slide" onRequestClose={()=>setPick(null)}>
      <View style={[L,{flex:1,backgroundColor:c.bg,paddingTop:StatusBar.currentHeight||30}]}>
        <Pressable onPress={()=>setPick(null)} style={{padding:14}}><Ionicons name="close" size={26} color={c.text}/></Pressable>
        <FlatList data={META.j} keyExtractor={x=>''+x.n} renderItem={({item})=>
          <Pressable onPress={()=>{setPick(null);go(item.p);}} style={{flexDirection:'row-reverse',justifyContent:'space-between',padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
            <Text style={{color:c.text,fontSize:17}}>الجزء {item.n}</Text><Text style={{color:c.sub}}>{CH[item.s-1].n} · آية {item.a} · ص {item.p}</Text></Pressable>}/></View></Modal>

    <Modal visible={fab} transparent animationType="fade" onRequestClose={()=>setFab(false)}>
      <Pressable style={[L,{flex:1,backgroundColor:'rgba(0,0,0,0.45)',justifyContent:'flex-end',alignItems:'center',paddingBottom:100}]} onPress={()=>setFab(false)}>
        <View style={{backgroundColor:c.page,borderRadius:40,borderWidth:1.5,borderColor:c.gold,padding:10,alignItems:'center'}}>
          <Pressable onPress={()=>{setFab(false);setView('rec');}} style={{flexDirection:'row-reverse',alignItems:'center',paddingVertical:6,paddingHorizontal:8}}>
            <View style={{width:58,height:58,borderRadius:29,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name="mic" size={28} color="#F3DC8A"/></View>
            <Text style={{color:c.text,fontSize:17,marginHorizontal:12}}>تسجيل</Text></Pressable>
          <Pressable onPress={()=>{setFab(false);setView('voice');}} style={{flexDirection:'row-reverse',alignItems:'center',paddingVertical:6,paddingHorizontal:8}}>
            <View style={{width:58,height:58,borderRadius:29,backgroundColor:c.band,alignItems:'center',justifyContent:'center'}}><Ionicons name="play" size={28} color="#F3DC8A"/></View>
            <Text style={{color:c.text,fontSize:17,marginHorizontal:12}}>استماع بصوتي</Text></Pressable>
          <Pressable onPress={()=>setFab(false)} style={{width:58,height:58,borderRadius:29,backgroundColor:'#B3261E',alignItems:'center',justifyContent:'center',marginTop:8}}>
            <Ionicons name="close" size={30} color="#fff"/></Pressable>
        </View></Pressable></Modal>

    <Modal visible={pick==='surah'} transparent animationType="slide" onRequestClose={()=>setPick(null)}>
      <View style={[L,{flex:1,backgroundColor:c.bg,paddingTop:StatusBar.currentHeight||30}]}>
        <Pressable onPress={()=>setPick(null)} style={{padding:14}}><Ionicons name="close" size={26} color={c.text}/></Pressable>
        <FlatList data={CH} keyExtractor={x=>''+x.id} renderItem={({item})=>
          <Pressable onPress={()=>{setPick(null);go(item.p);}} style={{flexDirection:'row-reverse',justifyContent:'space-between',padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
            <Text style={{color:c.text,fontSize:17}}>{item.id}. {item.n}</Text><Text style={{color:c.sub}}>{item.v} آية · ص {item.p}</Text></Pressable>}/></View></Modal>

    <Modal visible={pick==='page'} transparent animationType="fade" onRequestClose={()=>setPick(null)}>
      <Pressable style={[L,{flex:1,backgroundColor:'rgba(0,0,0,0.4)',justifyContent:'center',padding:30}]} onPress={()=>setPick(null)}>
        <Pressable style={{backgroundColor:c.page,borderRadius:16,borderWidth:1,borderColor:c.gold,padding:16}}>
          <Text style={{color:c.text,textAlign:'right',fontSize:16}}>الانتقال إلى صفحة (1 – 604)</Text>
          <TextInput value={pin} onChangeText={setPin} keyboardType="number-pad" autoFocus style={{marginVertical:12,padding:10,borderWidth:1,borderColor:c.gold,borderRadius:10,color:c.text,textAlign:'center',fontSize:20}}/>
          <Btn l="انتقال" f={()=>{const n=parseInt(pin,10);if(n>=1&&n<=604){setPick(null);go(n);}else note('أدخل رقماً من 1 إلى 604');}}/></Pressable></Pressable></Modal>

    <Modal visible={!!o&&view==='m'} transparent animationType="slide" onRequestClose={()=>setSel(null)}>
      <View style={[L,{flex:1}]}><Pressable style={{flex:1}} onPress={()=>setSel(null)}/>
      {!!o&&<View style={{backgroundColor:c.page,borderTopWidth:2,borderColor:c.gold,maxHeight:'60%',padding:14}}>
        <Text style={{color:c.sub,textAlign:'right'}}>{CH[o.s-1].n} · آية {o.a}</Text>
        <ScrollView><Text style={{fontFamily:'Hafs',fontSize:24,color:c.text,textAlign:'right',marginVertical:8}}>{o.t}</Text>
          <Text style={{color:c.sub,fontSize:15,textAlign:'left'}}>{TR[key]}</Text>
          <Text style={{color:c.sub,fontSize:11,textAlign:'left',marginTop:4}}>Translation: Pickthall</Text></ScrollView>
        <View style={{flexDirection:'row-reverse',justifyContent:'space-around'}}>
          <Btn l="نسخ" f={()=>{Clipboard.setStringAsync(txt);note('تم النسخ');}}/>
          <Btn l="مشاركة" f={()=>Share.share({message:txt+'\nقُرّاء'})}/>
          <Btn l="علامة" f={()=>{saveMarks([...marks,{page:o.p,s:o.s,a:o.a,t:CH[o.s-1].n,time:Date.now()}]);note('أُضيفت العلامة');}}/>
        </View></View>}</View>
    </Modal>
  </View>;
}
