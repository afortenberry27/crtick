import { Tabs } from 'expo-router';
import { TabBar } from '../../src/components/TabBar';
import { color } from '../../src/theme';

/** Home · Food styles · You. Search, Rate and Lists stay reachable as routes but are off the tab bar. */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.surface.canvas }, animation: 'shift' }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="styles" options={{ title: 'Food styles' }} />
      <Tabs.Screen name="you" options={{ title: 'You' }} />
      <Tabs.Screen name="search" options={{ title: 'Search', href: null }} />
      <Tabs.Screen name="rate" options={{ title: 'Rate', href: null }} />
      <Tabs.Screen name="lists" options={{ title: 'Lists', href: null }} />
    </Tabs>
  );
}
