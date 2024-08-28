import * as Switch from "@radix-ui/react-switch";

type SettingsSwitchProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export const SettingsSwitch = ({
  checked,
  onCheckedChange,
}: SettingsSwitchProps) => {
  return (
    <Switch.Root
      className="relative w-[60px] h-[30px] rounded-full bg-[#404040] px-2 py-1 data-[state=checked]:bg-[#514a2f]"
      onCheckedChange={onCheckedChange}
      checked={checked}
    >
      <Switch.Thumb className="bg-primary block w-[20px] h-[20px] bg-black rounded-full shadow transform transition-transform data-[state=checked]:translate-x-6" />
    </Switch.Root>
  );
};
