import { register } from "@/lib/component-registry";
import { A2UIText } from "./text";
import { A2UIImage } from "./image";
import { A2UIRow } from "./row";
import { A2UIColumn } from "./column";
import { A2UICard } from "./card";
import { A2UIButton } from "./button";
import { A2UIDivider } from "./divider";
import { A2UIIcon } from "./icon";
import { A2UITextField } from "./text-field";
import { A2UIChoicePicker } from "./choice-picker";
import { A2UIBarChart } from "./bar-chart";
import { A2UIStatCard } from "./stat-card";
import { A2UIFormStreak } from "./form-streak";
import { A2UIBadge } from "./badge";
import { A2UITable } from "./table";

let registered = false;

export function registerAllComponents() {
  if (registered) return;
  registered = true;

  register("Text", A2UIText);
  register("Image", A2UIImage);
  register("Row", A2UIRow);
  register("Column", A2UIColumn);
  register("Card", A2UICard);
  register("Button", A2UIButton);
  register("Divider", A2UIDivider);
  register("Icon", A2UIIcon);
  register("TextField", A2UITextField);
  register("ChoicePicker", A2UIChoicePicker);
  register("BarChart", A2UIBarChart);
  register("StatCard", A2UIStatCard);
  register("FormStreak", A2UIFormStreak);
  register("Badge", A2UIBadge);
  register("Table", A2UITable);
}
