import { Anton_400Regular } from '@expo-google-fonts/anton';
import {
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { JetBrainsMono_400Regular, JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';

/** Fontes da app; os nomes têm de bater certo com FONTS e tailwind.config.js. */
export const appFonts = {
  Anton_400Regular,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_800ExtraBold,
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
};

export const FONTS = {
  number: 'Anton_400Regular',
  title: 'Inter_800ExtraBold',
  body: 'Inter_400Regular',
  bodyLight: 'Inter_300Light',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
} as const;
