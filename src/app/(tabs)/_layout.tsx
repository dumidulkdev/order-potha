import { Tabs } from 'expo-router';
import { TabBar } from '../../ui/parts';
import { useTheme } from '../../ui/theme';
export default function TabsLayout() {
  const t = useTheme();
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.bg } }} tabBar={p => <TabBar index={p.state.index} go={n => { const r = p.state.routes.find(x => x.name === n); if (r) p.navigateToTab(r.key); }} />}>{['index', 'orders', 'money', 'more'].map(n => <Tabs.Screen key={n} name={n} />)}</Tabs>;
}
