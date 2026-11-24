import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';

// Percentages instead of useWindowDimensions, so web server-rendering and the browser agree (no hydration mismatch).
export function BackgroundCircles() {
    return (
        <View style={styles.background}>
            <View style={[styles.circle, styles.circleOuter]} />
            <View style={[styles.circle, styles.circleInner]} />
        </View>
    );
}

const styles = StyleSheet.create({
    background: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
    },

    // 220% of screen width, centred; bottom edge at 47% / 42% of screen height.
    circle: {
        position: 'absolute',
        width: '220%',
        aspectRatio: 1,
        left: '-60%',
        borderRadius: 9999,
        backgroundColor: colors.cream,
    },

    circleOuter: {
        bottom: '53%',
        opacity: 0.5,
    },

    circleInner: {
        bottom: '58%',
    },
});