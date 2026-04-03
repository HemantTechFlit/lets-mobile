import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

const BotScreen = () => {
  const { t } = useTranslation();
  return (
    <SafeAreaView>
      <Text>{t("bot.placeholder")}</Text>
    </SafeAreaView>
  );
};

export default BotScreen;
