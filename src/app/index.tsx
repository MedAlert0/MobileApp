import { Link, Redirect } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoggedIn } from '../logic/useLoggedIn';
import { colors } from '../theme/colors';

export default function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const circleSize = width * 2.2;

const { checking, loggedIn } = useLoggedIn();
  if (checking) return null;
  if (loggedIn) return <Redirect href="/home" />;

  return (

    <SafeAreaView style={styles.container} edges={['bottom']}>

        <View style={styles.background} pointerEvents="none">
            <View
              style={[
                styles.circleOuter,
                {
                  width: circleSize,
                  height: circleSize,
                  borderRadius: circleSize / 2,
                  top: height * 0.47 - circleSize,
                  left: (width - circleSize) / 2,
                },
              ]}
            />
            <View
              style={[
                styles.circleInner,
                {
                  width: circleSize,
                  height: circleSize,
                  borderRadius: circleSize / 2,
                  top: height * 0.42 - circleSize,
                  left: (width - circleSize) / 2,
                },
              ]}
            />
         </View>

      <View style={styles.content}>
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
        
        <View style={styles.features}>
          <View style={styles.featureRow}>
            <Image source={require('../../assets/images/Check.png')} style={styles.checkIcon} accessible={false} />
            <Text style={styles.featureText}>Reminders from the dispenser</Text>
          </View>

          <View style={styles.featureRow}>
            <Image source={require('../../assets/images/Check.png')} style={styles.checkIcon} accessible={false} />
            <Text style={styles.featureText}>Alerts on your phone if a dose is missed</Text>
          </View>

          <View style={styles.featureRow}>
            <Image source={require('../../assets/images/Check.png')} style={styles.checkIcon} accessible={false} />
            <Text style={styles.featureText}>Refill warnings before pills run out</Text>
          </View>
        </View>

      </View>

      <View style={styles.actions}>
        <Link href="/signup" asChild>
          <Pressable style={styles.buttonPrimary} accessibilityRole="button">
            <Text style={styles.buttonPrimaryText}>Create account</Text>
          </Pressable>
        </Link>

        <Link href="/login" asChild>
          <Pressable style={styles.buttonSecondary} accessibilityRole="button">
            <Text style={styles.buttonSecondaryText}>I already have an account</Text>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  logo: {
    width: 178,
    height: 53,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginTop: 16,
  },

  hero: {
    width: 150,
    height: 150,
    resizeMode: 'contain',
    alignSelf: 'center'
  },

 text: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '300',
    textAlign: 'center'
  },

  container: {
    flex: 1,
    justifyContent: 'space-evenly',
    padding: 24,
    gap: 16,
    backgroundColor: colors.background,
  },

  content: {
    gap: 19,
  },

  heading: {
    color: colors.dark,
    fontSize: 30,
    fontWeight: '600',
    textAlign: 'center',
  },

  background: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  overflow: 'hidden',
},

  circleOuter: {
    position: 'absolute',
    backgroundColor: colors.cream,
    opacity: 0.5,
  },

  circleInner: {
    position: 'absolute',
    backgroundColor: colors.cream,
  },

  actions: {
    gap: 12,
  },

  buttonPrimary: {
  backgroundColor: colors.dark,  
  borderRadius: 999,              
  paddingVertical: 14,            
  alignItems: 'center',           
},
buttonPrimaryText: {
  color: colors.surface,          
  fontSize: 17,
  fontWeight: '600',
},

  buttonSecondary: {
  borderWidth: 2,
  borderColor: colors.dark,  
  borderRadius: 999,              
  paddingVertical: 14,            
  alignItems: 'center',           
},
buttonSecondaryText: {
  color: colors.dark,          
  fontSize: 17,
  fontWeight: '600',
},

features: {
    gap: 12,
    marginTop: 8,
  },

featureRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
},
featureText: {
    flex: 1,
    color: colors.dark,
    fontSize: 16,
  },

checkIcon: {
    width: 26,
    height: 26,
},

});