import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors } from '../theme/colors';

export function BackgroundCircles() {
    const { width, height } = useWindowDimensions();
    const circleSize = width * 2.2;

    return (
        <View style={styles.background}>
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

    circleOuter: {
        position: 'absolute',
        backgroundColor: colors.cream,
        opacity: 0.5,
    },

    circleInner: {
        position: 'absolute',
        backgroundColor: colors.cream,
    },
});