import { useColorScheme } from 'react-native';
import { useStore } from '../store';
const light = {
  dark: false, bg: '#F1F6F3', card: '#FFFFFF', sunk: '#E8F0EB', ink: '#10201A', sub: '#566A61', faint: '#8FA198', line: '#DFE8E3',
  bar: '#10231C', barInk: '#FFFFFF', barFaint: '#8DA69B', brand: '#0E3B2E', green: '#0F7A54', onGreen: '#FFFFFF', mint: '#D9F3E5', onMint: '#0B5A3D',
  coral: '#D8431F', coralBg: '#FDE6DF', amber: '#8F5A00', amberBg: '#FCEFD2', blue: '#215F9E', blueBg: '#E0ECF8', heroA: '#0B4A36', heroB: '#17A06D', press: 'rgba(16,32,26,0.06)', scrim: 'rgba(8,20,15,0.5)',
};
const dark: typeof light = {
  dark: true, bg: '#0A110E', card: '#131D19', sunk: '#1B2823', ink: '#E9F2ED', sub: '#9DB1A7', faint: '#6C8076', line: '#22312B',
  bar: '#182721', barInk: '#FFFFFF', barFaint: '#7F978C', brand: '#0E3B2E', green: '#4FD69C', onGreen: '#052317', mint: '#16382B', onMint: '#8FE8BF',
  coral: '#FF8B6E', coralBg: '#3A1D15', amber: '#F0BD5E', amberBg: '#33270F', blue: '#8DBDEE', blueBg: '#15273A', heroA: '#0A3527', heroB: '#11694A', press: 'rgba(255,255,255,0.07)', scrim: 'rgba(0,0,0,0.62)',
};
export type Theme = typeof light;
export const useTheme = (): Theme => { const sys = useColorScheme(); const { s } = useStore(); return (s.theme === 'auto' ? sys === 'dark' : s.theme === 'dark') ? dark : light; };
export const font = { r: 'Yaldevi_400Regular', m: 'Yaldevi_500Medium', s: 'Yaldevi_600SemiBold', b: 'Yaldevi_700Bold' };
