import { useLocalSearchParams } from "expo-router";
import AddEdit from "../../../../../../src/components/business/branches/AddEdit";

export default function FinanceAddPage() {
  let { id } = useLocalSearchParams();
  return <AddEdit id={id} />;
}
