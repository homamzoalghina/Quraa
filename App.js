import React,{useState,useEffect,useMemo,useRef,useCallback} from 'react';
import {View,Text,FlatList,Pressable,Modal,ScrollView,TextInput,useWindowDimensions,useColorScheme,StatusBar,Share} from 'react-native';
import {useFonts} from 'expo-font';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PAGES from './pages.json';
import META from './chapters.json';
import TR from './trans.json';

const CH=META.c, MARK=/^[٠-٩]+$/;
const norm=s=>s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const AY=new Map();
PAGES.forEach((pg,i)=>pg.forEach(l=>l.k==='a'&&l.w.forEach(([t,s,a])=>{
  const k=s+':'+a;let o=AY.get(k);if(!o){o={s,a,p:i+1,t:''};AY.set(k,o);}
  if(!MARK.test(t))o.t+=(o.t?' ':'')+t;})));
const AYL=[...AY.values()];

const Pg=React.memo(({p,w,sel,onTap,c})=>{
  const fs=Math.min(w*0.047,30),lh=fs*1.95;
  return <ScrollView style={{width:w}} contentContainerStyle={{padding:10}}>
    <View style={{borderWidth:2,borderColor:c.gold,padding:6,backgroundColor:c.page}}>
      {PAGES[p-1].map((l,i)=>{
        if(l.k==='s')return <View key={i} style={{height:lh,borderWidth:1,borderColor:c.gold,backgroundColor:c.head,justifyContent:'center',marginVertical:2}}>
          <Text style={{textAlign:'center',fontFamily:'Hafs',fontSize:fs*1.1,color:c.green}}>سورة {CH[l.n-1].n}</Text></View>;
        if(l.k==='b')return <View key={i} style={{height:lh,justifyContent:'center'}}>
          <Text style={{textAlign:'center',fontFamily:'Hafs',fontSize:fs,color:c.text}}>{META.bas}</Text></View>;
        return <View key={i} style={{height:lh,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}>
          {l.w.map(([t,s,a],j)=>{
            const on=sel&&sel.s===s&&sel.a===a;
            return <Pressable key={j} onPress={()=>onTap(s,a)}>
              <Text style={{fontFamily:'Hafs',fontSize:fs,color:MARK.test(t)?c.gold:c.text,backgroundColor:on?c.sel:'transparent'}}>{MARK.test(t)?'\u06DD'+t:t}</Text></Pressable>;})}
        </View>;})}
    </View>
    <Text style={{textAlign:'center',color:c.sub,marginTop:6}}>{p}</Text>
  </ScrollView>;});

export default function App(){
  const [ok]=useFonts({Hafs:require('./Hafs.ttf')});
  const dark=useColorScheme()==='dark',{width}=useWindowDimensions();
  const c=dark?{bg:'#10130F',page:'#171B16',head:'#1F2A1F',text:'#EDEADF',sub:'#9A9A8E',green:'#8FD0A0',gold:'#D9B34A',sel:'#3A4A2A',bar:'#0F5132'}
              :{bg:'#FBF8EF',page:'#FFFDF7',head:'#EAF3DE',text:'#1B1B18',sub:'#6B6B60',green:'#0F5132',gold:'#B8901F',sel:'#F6E7B0',bar:'#0F5132'};
  const [view,setView]=useState('m'),[page,setPage]=useState(1),[sel,setSel]=useState(null),[marks,setMarks]=useState([]),[q,setQ]=useState(''),[ready,setReady]=useState(false),[toast,setToast]=useState('');
  const list=useRef(null);
  useEffect(()=>{(async()=>{
    try{const p=await AsyncStorage.getItem('last');if(p)setPage(+p);const m=await AsyncStorage.getItem('marks');if(m)setMarks(JSON.parse(m));}catch(e){}
    setReady(true);})();},[]);
  const saveMarks=m=>{setMarks(m);AsyncStorage.setItem('marks',JSON.stringify(m)).catch(()=>{});};
  const goto=(p,s)=>{setPage(p);setSel(s||null);setView('m');AsyncStorage.setItem('last',''+p).catch(()=>{});
    setTimeout(()=>list.current&&list.current.scrollToIndex({index:p-1,animated:false}),50);};
  const onTap=useCallback((s,a)=>setSel({s,a}),[]);
  const first=PAGES[page-1].find(l=>l.k==='a'),sn=first?first.w[0][1]:PAGES[page-1][0].n;
  const pm=marks.find(m=>m.page===page&&!m.a);
  const togglePage=()=>saveMarks(pm?marks.filter(m=>m!==pm):[...marks,{page,t:'سورة '+CH[sn-1].n,time:Date.now()}]);
  const res=useMemo(()=>{const n=norm(q.trim());if(n.length<2)return[];const r=[];for(const o of AYL){if(norm(o.t).includes(n)){r.push(o);if(r.length>=50)break;}}return r;},[q]);
  const note=m=>{setToast(m);setTimeout(()=>setToast(''),1500);};
  if(!ok||!ready)return <View style={{flex:1,backgroundColor:c.bg}}/>;
  const o=sel&&AY.get(sel.s+':'+sel.a),key=sel&&sel.s+':'+sel.a;
  const txt=o&&o.t+' ﴿'+o.a+'﴾ ['+CH[o.s-1].n+' '+o.a+']';
  const Btn=({l,f})=><Pressable onPress={f} style={{padding:10}}><Text style={{color:c.green,fontSize:15}}>{l}</Text></Pressable>;
  return <View style={{flex:1,backgroundColor:c.bg,paddingTop:StatusBar.currentHeight||30}}>
    <StatusBar barStyle="light-content"/>
    <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',padding:12,backgroundColor:c.bar}}>
      <Text style={{color:'#fff',fontSize:17}}>{view==='m'?'سورة '+CH[sn-1].n+' · صفحة '+page:view==='i'?'الفهرس':view==='s'?'البحث':'علاماتي'}</Text>
      {view==='m'&&<Pressable onPress={togglePage}><Text style={{color:'#E8C766',fontSize:20}}>{pm?'★':'☆'}</Text></Pressable>}
    </View>
    <View style={{flex:1}}>
      {view==='m'&&<FlatList ref={list} data={PAGES.map((_,i)=>i+1)} keyExtractor={i=>''+i} horizontal inverted pagingEnabled
        initialScrollIndex={page-1} getItemLayout={(_,i)=>({length:width,offset:width*i,index:i})} windowSize={3} initialNumToRender={1} maxToRenderPerBatch={1}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={e=>{const p=Math.round(e.nativeEvent.contentOffset.x/width)+1;setPage(p);setSel(null);AsyncStorage.setItem('last',''+p).catch(()=>{});}}
        renderItem={({item})=><Pg p={item} w={width} sel={sel&&AY.get(sel.s+':'+sel.a).p===item?sel:null} onTap={onTap} c={c}/>}/>}
      {view==='i'&&<FlatList data={CH} keyExtractor={x=>''+x.id} renderItem={({item})=>
        <Pressable onPress={()=>goto(item.p)} style={{flexDirection:'row-reverse',justifyContent:'space-between',padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
          <Text style={{color:c.text,fontSize:17}}>{item.id}. {item.n}</Text><Text style={{color:c.sub}}>{item.v} آية · ص {item.p}</Text></Pressable>}/>}
      {view==='s'&&<View style={{flex:1}}>
        <TextInput value={q} onChangeText={setQ} placeholder="ابحث بكلمة أو عبارة" placeholderTextColor={c.sub} style={{margin:12,padding:10,borderWidth:1,borderColor:c.gold,color:c.text,textAlign:'right',fontSize:16}}/>
        <FlatList data={res} keyExtractor={x=>x.s+':'+x.a} ListEmptyComponent={q.trim().length>1?<Text style={{color:c.sub,textAlign:'center',margin:20}}>لا توجد نتائج</Text>:null}
          renderItem={({item})=><Pressable onPress={()=>goto(item.p,{s:item.s,a:item.a})} style={{padding:12,borderBottomWidth:0.5,borderColor:c.sub}}>
            <Text style={{fontFamily:'Hafs',fontSize:20,color:c.text,textAlign:'right'}} numberOfLines={2}>{item.t}</Text>
            <Text style={{color:c.sub,textAlign:'right'}}>{CH[item.s-1].n} · آية {item.a} · صفحة {item.p}</Text></Pressable>}/></View>}
      {view==='b'&&<FlatList data={marks} keyExtractor={x=>''+x.time} ListEmptyComponent={<Text style={{color:c.sub,textAlign:'center',margin:20}}>لا توجد علامات بعد</Text>}
        renderItem={({item})=><Pressable onPress={()=>goto(item.page,item.a?{s:item.s,a:item.a}:null)} onLongPress={()=>saveMarks(marks.filter(m=>m!==item))} style={{padding:14,borderBottomWidth:0.5,borderColor:c.sub}}>
          <Text style={{color:c.text,fontSize:16,textAlign:'right'}}>{item.t}{item.a?' · آية '+item.a:''} · صفحة {item.page}</Text></Pressable>}/>}
    </View>
    <View style={{flexDirection:'row-reverse',justifyContent:'space-around',borderTopWidth:0.5,borderColor:c.sub,backgroundColor:c.page}}>
      {[['m','المصحف'],['i','الفهرس'],['s','البحث'],['b','علاماتي']].map(([k,l])=>
        <Pressable key={k} onPress={()=>setView(k)} style={{padding:14}}><Text style={{color:view===k?c.green:c.sub,fontSize:15}}>{l}</Text></Pressable>)}
    </View>
    {!!toast&&<View style={{position:'absolute',bottom:80,alignSelf:'center',backgroundColor:'#222',padding:10,borderRadius:8}}><Text style={{color:'#fff'}}>{toast}</Text></View>}
    <Modal visible={!!o&&view==='m'} transparent animationType="slide" onRequestClose={()=>setSel(null)}>
      <Pressable style={{flex:1}} onPress={()=>setSel(null)}/>
      {!!o&&<View style={{backgroundColor:c.page,borderTopWidth:2,borderColor:c.gold,maxHeight:'60%',padding:14}}>
        <Text style={{color:c.sub,textAlign:'right'}}>{CH[o.s-1].n} · آية {o.a}</Text>
        <ScrollView><Text style={{fontFamily:'Hafs',fontSize:24,color:c.text,textAlign:'right',marginVertical:8}}>{o.t}</Text>
          <Text style={{color:c.sub,fontSize:15,textAlign:'left',writingDirection:'ltr'}}>{TR[key]}</Text>
          <Text style={{color:c.sub,fontSize:11,textAlign:'left',marginTop:4}}>Translation: Pickthall</Text></ScrollView>
        <View style={{flexDirection:'row-reverse',justifyContent:'space-around'}}>
          <Btn l="نسخ" f={()=>{Clipboard.setStringAsync(txt);note('تم النسخ');}}/>
          <Btn l="مشاركة" f={()=>Share.share({message:txt+'\nقُرّاء'})}/>
          <Btn l="علامة" f={()=>{saveMarks([...marks,{page:o.p,s:o.s,a:o.a,t:CH[o.s-1].n,time:Date.now()}]);note('أُضيفت العلامة');}}/>
        </View></View>}
    </Modal>
  </View>;
}
