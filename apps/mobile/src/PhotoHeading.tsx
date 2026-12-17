import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export const photos = {
  mountain: require('../assets/welcome/mountain.jpg'),
  dunes: require('../assets/welcome/dunes.jpg'),
  flowers: require('../assets/welcome/flowers.jpg'),
  coast: require('../assets/welcome/coast.jpg'),
};

export function PhotoHeading({ image, title }: { image: ImageSourcePropType; title: string }) {
  return <View style={styles.cover}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><Image accessible={false} source={image} resizeMode="cover" style={styles.image} />
    <Svg accessible={false} pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs><LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#101916" stopOpacity={0.03}/>
        <Stop offset="0.38" stopColor="#101916" stopOpacity={0.22}/>
        <Stop offset="1" stopColor="#08120e" stopOpacity={0.91}/>
      </LinearGradient></Defs>
      <Rect width="100%" height="100%" fill="url(#shade)" />
    </Svg></View>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
  </View>;
}

const styles = StyleSheet.create({
  cover: { minHeight: 168, overflow: 'hidden', borderRadius: 21, backgroundColor: '#273a30', justifyContent: 'flex-end', padding: 20 },
  image: { width: '100%', height: '100%' },
  title: { color: '#fff', fontSize: 33, lineHeight: 39, letterSpacing: -1.4, fontWeight: '600' },
});
