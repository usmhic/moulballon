import {
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  type FlatListProps,
  KeyboardAvoidingView,
  RefreshControl,
  type RefreshControlProps,
  ScrollView,
  type ScrollViewProps,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inRows } from '@/domain/layout';
import { useLayout } from './use-layout';
import { useUi } from './use-ui';

/** A page that scrolls: as wide as the phone, and centred on wider screens. */
export function Page({
  ref,
  ...props
}: ScrollViewProps & { ref?: Ref<ComponentRef<typeof ScrollView>> }) {
  const { styles } = useUi();
  const { page } = useLayout();
  return (
    <ScrollView
      ref={ref}
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      {...props}
      contentContainerStyle={[styles.page, page, props.contentContainerStyle]}
    />
  );
}

/** A list of cards: one below the other on phones, side by side where there is room. */
export function CardList<T extends { id: string }>({
  data,
  renderItem,
  ...props
}: Omit<
  FlatListProps<T | null>,
  'data' | 'renderItem' | 'numColumns' | 'keyExtractor' | 'contentContainerStyle'
> & {
  data: readonly T[];
  renderItem: (item: T) => ReactElement;
}) {
  const { styles } = useUi();
  const { list, columns } = useLayout();
  return (
    <FlatList
      // A list cannot change its columns while it lives, so turning the phone makes a new one.
      key={columns}
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      {...props}
      data={inRows(data, columns)}
      keyExtractor={(item, i) => item?.id ?? `empty-${i}`}
      numColumns={columns}
      columnWrapperStyle={columns > 1 ? styles.cardRow : undefined}
      contentContainerStyle={[styles.page, list]}
      renderItem={({ item }) => (
        <View style={columns > 1 ? styles.cell : undefined}>{item ? renderItem(item) : null}</View>
      )}
    />
  );
}

/** Things that scroll sideways, to the very edge of the page. */
export function Strip({ children, ...props }: ScrollViewProps) {
  const { styles } = useUi();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      {...props}
      contentContainerStyle={styles.stripContent}
      style={styles.strip}
    >
      {children}
    </ScrollView>
  );
}

/**
 * A page with a form: it shrinks when the keyboard opens, so the field being filled in and the main
 * button stay in view. Android draws the keyboard over the app too, so both phones need it.
 */
export function FormPage({ children }: { children: ReactNode }) {
  const { styles } = useUi();
  const page = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  return (
    <View
      ref={page}
      style={styles.screen}
      // How far down the page starts: under a header, or at the top of the screen.
      onLayout={() => page.current?.measureInWindow((_x, y) => setTop(y))}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={top}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Pull to refresh, in the brand colour. */
export function Refresh(props: RefreshControlProps) {
  const { colors } = useUi();
  return (
    <RefreshControl
      tintColor={colors.pitch}
      colors={[colors.pitch]}
      progressBackgroundColor={colors.surface}
      {...props}
    />
  );
}

/** Actions that stay within reach of the thumb while the page scrolls. */
export function BottomBar({ children }: { children: ReactNode }) {
  const { styles } = useUi();
  const { bottom } = useSafeAreaInsets();
  const { page } = useLayout();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, 12) }]}>
      <View style={[styles.barContent, page]}>{children}</View>
    </View>
  );
}

/** At the end of a list while the next part is on its way. */
export function ListEnd({ loading }: { loading: boolean }) {
  const { colors } = useUi();
  if (!loading) return null;
  return <ActivityIndicator size="large" color={colors.pitch} style={{ padding: 24 }} />;
}
