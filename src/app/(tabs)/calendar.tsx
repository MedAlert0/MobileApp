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
import { formatLocalTime } from '../../logic/dates';
import { JumpToNowButton } from '../../components/JumpToNowButton';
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
  const { rows, nowKey, now, loading, loadingPast, loadingFuture, error, loadPast, loadFuture } =
    useSchedule(medications, !medsLoading);

  const listRef = useRef<FlatList<CalendarRow>>(null);

  // Keys of the rows currently on screen. Drives the pinned date and whether
  // "now" is in view.
  const [topRowKey, setTopRowKey] = useState<string | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<string[] | null>(null);
  const onViewableItemsChanged = useRef(({ viewableItems }: ViewableChange) => {
    const top = viewableItems.reduce<ViewToken | null>(
      (min, t) => (t.index != null && (min === null || t.index < min.index!) ? t : min),
      null,
    );
    setTopRowKey(top ? top.item.key : null);
    setVisibleKeys(viewableItems.map((t) => t.item.key));
  }).current;

  // Hidden until the first visibility report, so it doesn't flash on open.
  const showJumpToNow =
    nowKey !== null && visibleKeys !== null && !visibleKeys.includes(nowKey);

  const scrollToNow = useCallback(() => {
    const index = rows.findIndex((r) => r.key === nowKey);
    if (index < 0) return;
    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
  }, [rows, nowKey]);

  // Rows have variable heights, so a far-away row may not be measured yet.
  // Jump near it using the average row height, then retry once it renders.
  const onScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({
        offset: info.index * info.averageItemLength,
        animated: false,
      });
      setTimeout(() => {
        listRef.current?.scrollToIndex({ index: info.index, animated: true, viewPosition: 0 });
      }, 100);
    },
    [],
  );

  const topIndex = topRowKey ? rows.findIndex((r) => r.key === topRowKey) : -1;
  const pinnedDay = topIndex > 0 && !isFirstOfDay(rows, topIndex) ? rows[topIndex].day : null;

  const headerDay = topIndex >= 0 ? rows[topIndex].day : new Date();
  const monthText = headerDay.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  const renderItem = useCallback<ListRenderItem<CalendarRow>>(
    ({ item, index }) => {
      const first = isFirstOfDay(rows, index);
      const isNow = item.key === nowKey;
      // The line goes after a dose that is already past, before one still to come.
      const lineAfter = isNow && item.kind === 'dose' && item.dose.at <= now;
      const nowLine = isNow && (
        <View style={[styles.nowRow, lineAfter ? styles.nowRowAfter : styles.nowRowBefore]}>
          <Text style={styles.nowText}>Now · {formatLocalTime(now)}</Text>
          <View style={styles.nowLine} />
        </View>
      );
      return (
        <View style={[styles.row, first && styles.firstOfDay]}>
          <View style={styles.dateColumn}>{first && <DayLabel day={item.day} />}</View>
          <View style={styles.content}>
            {!lineAfter && nowLine}
            {item.kind === 'dose' ? <DoseCard dose={item.dose} /> : <EmptyDay />}
            {lineAfter && nowLine}
          </View>
        </View>
      );
    },
    [rows, nowKey, now],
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
      <View style={styles.header}>
        <Text style={styles.title}>Calendar</Text>
        <Text style={styles.month}>{monthText}</Text>
      </View>
      {error !== '' && <Text style={styles.error}>{error}</Text>}
      <View style={styles.flex}>
        <FlatList
          extraData={now}
          ref={listRef}
          data={rows}
          onScrollToIndexFailed={onScrollToIndexFailed}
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
        {showJumpToNow && <JumpToNowButton onPress={scrollToNow} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.dark,
  },
  month: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.dark,
    opacity: 0.6,
  },
    nowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // Space between the line and the card, on whichever side the card is.
  nowRowBefore: {
    marginBottom: 8,
  },
  nowRowAfter: {
    marginTop: 8,
  },
  nowText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.danger,
  },
  nowLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: colors.danger,
  },
});
