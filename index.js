import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView, Pressable} from 'react-native';
import {registerRootComponent} from 'expo';
import * as Clipboard from 'expo-clipboard';

// نحمّل التطبيق داخل try/catch: إذا فشل شي وقت التحميل بنعرضه بدل ما يقفل التطبيق
let AppComponent = null;
let loadError = null;
try {
  AppComponent = require('./App').default;
} catch (e) {
  loadError = e;
}

const listeners = new Set();
let current = loadError ? {where: 'خطأ وقت تحميل الملفات', err: loadError} : null;

function report(where, err) {
  current = {where, err};
  listeners.forEach(f => f(current));
}

// نلتقط الأخطاء اللي ما بتنمسك (وقت التشغيل وأحداث الواجهة)
if (global.ErrorUtils) {
  ErrorUtils.setGlobalHandler((err, isFatal) => {
    report(isFatal ? 'خطأ قاتل' : 'خطأ', err);
  });
}

function fmt(info) {
  if (!info) return '';
  const e = info.err || {};
  return `${info.where}\n\n${e.name || ''}: ${e.message || String(e)}\n\n${e.stack || ''}`;
}

function ErrorScreen({info, onDismiss}) {
  const text = fmt(info) || 'لا يوجد تفاصيل';
  return (
    <View style={{flex: 1, backgroundColor: '#fff', paddingTop: 60, paddingHorizontal: 14}}>
      <Text style={{fontSize: 18, fontWeight: '700', marginBottom: 10, color: '#000'}}>تشخيص الخطأ</Text>
      <View style={{flexDirection: 'row', gap: 10, marginBottom: 10}}>
        <Pressable onPress={() => Clipboard.setStringAsync(text)}
          style={{flex: 1, backgroundColor: '#0F5132', padding: 12, borderRadius: 8}}>
          <Text style={{color: '#fff', textAlign: 'center'}}>نسخ</Text>
        </Pressable>
        {onDismiss ? (
          <Pressable onPress={onDismiss}
            style={{flex: 1, backgroundColor: '#999', padding: 12, borderRadius: 8}}>
            <Text style={{color: '#fff', textAlign: 'center'}}>متابعة</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView>
        <Text selectable style={{fontSize: 12, color: '#000'}}>{text}</Text>
      </ScrollView>
    </View>
  );
}

class Boundary extends React.Component {
  constructor(p) {
    super(p);
    this.state = {err: null};
  }
  static getDerivedStateFromError(err) {
    return {err};
  }
  componentDidCatch(err) {
    report('خطأ في الشاشة (render)', err);
  }
  render() {
    if (this.state.err) {
      return <ErrorScreen info={{where: 'خطأ في الشاشة (render)', err: this.state.err}}
        onDismiss={() => this.setState({err: null})} />;
    }
    return this.props.children;
  }
}

function Root() {
  const [info, setInfo] = useState(current);
  useEffect(() => {
    const f = i => setInfo(i);
    listeners.add(f);
    return () => listeners.delete(f);
  }, []);

  if (!AppComponent) return <ErrorScreen info={info} />;
  return (
    <>
      {info && <ErrorScreen info={info} onDismiss={() => { current = null; setInfo(null); }} />}
      {!info && <Boundary><AppComponent /></Boundary>}
    </>
  );
}

registerRootComponent(Root);
