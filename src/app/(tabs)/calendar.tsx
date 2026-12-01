import { useCallback, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    FlatListProps,
    ListRenderItem,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DayLabel } from '../../components/DayLabel';
import { DoseCard } from '../../components/DoseCard';
import { EmptyDay } from '../../components/EmptyDay';
import { useMedications } from '../../logic/useMedications';
import { CalendarRow, useSchedule } from '../../logic/useSchedule';
import { colors } from '../../theme/colors';

const DATE_COLUMN_WIDTH = 56;

type ViewableChange = Parameters<NonNullable<FlatListProps<CalendarRow>['onViewableItemsChanged']>>[0];
type ViewToken = ViewableChange['viewableItems'][number];

function isFirstOfDay(rows: CalendarRow[], index: number) {
  return index === 0 || rows[index - 1].dayKey !== rows[index].dayKey;
}

export default function CalendarScreen() {
  const { medications, loading: medsLoading } = useMedications();
  const { rows, loading, loadingPast, loadingFuture, error, loadPast, loadFuture } =
    useSchedule(medications, !medsLoading);

  // Pinned date for when the first row of the top day has scrolled away.
  const [topRowKey, setTopRowKey] = useState<string | null>(null);
  const onViewableItemsChanged = useRef(({ viewableItems }: ViewableChange) => {
    const top = viewableItems.reduce<ViewToken | null>(
      (min, t) => (t.index != null && (min === null || t.index < min.index!) ? t : min),
      null,
    );
    setTopRowKey(top ? top.item.key : null);
  }).current;

  const topIndex = topRowKey ? rows.findIndex((r) => r.key === topRowKey) : -1;
  const pinnedDay = topIndex > 0 && !isFirstOfDay(rows, topIndex) ? rows[topIndex].day : null;

  const renderItem = useCallback<ListRenderItem<CalendarRow>>(
    ({ item, index }) => {
      const first = isFirstOfDay(rows, index);
      return (
        <View style={[styles.row, first && styles.firstOfDay]}>
          <View style={styles.dateColumn}>{first && <DayLabel day={item.day} />}</View>
          <View style={styles.content}>
            {item.kind === 'dose' ? <DoseCard dose={item.dose} /> : <EmptyDay />}
          </View>
        </View>
      );
    },
    [rows],
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.dark} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {error !== '' && <Text style={styles.error}>{error}</Text>}
      <View style={styles.flex}>
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={renderItem}
          // Older rows are prepended; keep the visible row in place when that happens.
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          onStartReached={loadPast}
          onStartReachedThreshold={0.5}
          onEndReached={loadFuture}
          onEndReachedThreshold={0.5}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 10 }}
          initialNumToRender={12}
          windowSize={11}
          ListHeaderComponent={loadingPast ? <ActivityIndicator style={styles.spinner} /> : undefined}
          ListFooterComponent={loadingFuture ? <ActivityIndicator style={styles.spinner} /> : undefined}
          contentContainerStyle={styles.list}
        />
        {pinnedDay && (
          <View style={styles.pinned} pointerEvents="none">
            <DayLabel day={pinnedDay} />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  flex: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    paddingHorizontal: 8,
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    paddingTop: 6,
  },
  firstOfDay: {
    paddingTop: 20,
  },
  dateColumn: {
    width: DATE_COLUMN_WIDTH,
  },
  content: {
    flex: 1,
    paddingRight: 8,
  },
  pinned: {
    position: 'absolute',
    top: 6,
    left: 8,
    width: DATE_COLUMN_WIDTH,
  },
  spinner: {
    paddingVertical: 12,
  },
  error: {
    padding: 12,
    color: colors.danger,
  },
});
