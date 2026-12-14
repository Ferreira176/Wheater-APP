import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Ecrã provisório da fase 1: só confirma tipografia, cores e tema claro/escuro.
export default function Home() {
  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-paper-dark">
      <View className="flex-1 justify-center px-8">
        <Text className="font-medium text-base text-muted dark:text-muted-dark">Lisboa</Text>
        <Text className="font-thin text-[120px] leading-[132px] text-ink dark:text-ink-dark">--°</Text>
        <Text className="font-light text-2xl text-ink dark:text-ink-dark">Wheater App</Text>
      </View>
    </SafeAreaView>
  );
}
