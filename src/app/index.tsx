import { Link } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

export default function WelcomeScreen() {
  return (
        <View style={styles.container}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            accessibilityLabel="MedAlert"
          />

          <Image
            source={require('../../assets/images/Hero.png')}
            style={styles.hero}
            accessibilityLabel="Hero"
          />
          
          <View style={styles.content}>
            <Text style={styles.heading}>Never miss a dose</Text>
          </View>

          <View style={styles.content}>
            <Text style={styles.text}>MedAlert reminds at the right time, checks if pills are taken and tells you when one is missed.</Text>
          </View>

      <View style={styles.actions}>
        <Link href="/signup">Create account</Link>
        <Link href="/login">I already have an account</Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({

  logo: {
    width: 178,
    height: 53,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginTop: 64,
  },
  hero: {
    width: 150,
    height: 150,
    resizeMode: 'contain',
    alignSelf: 'center',
    gap: 20
  },

 text: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '300',
    textAlign: 'center'
  },

  container: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    backgroundColor: colors.background,
  },
  content: {
    gap: 16,
  },
  heading: {
    color: colors.dark,
    fontSize: 30,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: {

  },
  actions: {
    gap: 12,
  },
});