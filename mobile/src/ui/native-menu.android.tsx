import {
  Box,
  DropdownMenuGroup,
  DropdownMenuPopup,
  Host,
  Icon,
  RNHostView,
  SelectableDropdownMenuItem,
  Text,
} from '@expo/ui/jetpack-compose';
import { verticalScroll } from '@expo/ui/jetpack-compose/modifiers';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { NativeMenuProps } from './native-menu';
import { useUi } from './use-ui';

/** Material's menu in the brand's colours: Expo's ready-made one takes those of the wallpaper. */
export function NativeMenu({ options, value, onChoose, style, children }: NativeMenuProps) {
  const { colors, isDark, rtl } = useUi();
  const [open, setOpen] = useState(false);
  return (
    <View style={style}>
      <Host
        matchContents
        colorScheme={isDark ? 'dark' : 'light'}
        layoutDirection={rtl ? 'rightToLeft' : 'leftToRight'}
        seedColor={colors.pitchFill}
        colorOverrides={{
          surfaceContainerLow: colors.surface,
          onSurface: colors.ink,
          onSurfaceVariant: colors.ink,
          tertiaryContainer: colors.pitchSoft,
          onTertiaryContainer: colors.pitch,
        }}
      >
        <Box>
          <RNHostView matchContents>
            <Pressable
              onPress={() => setOpen(true)}
              android_disableSound
              focusable={false}
              accessible={false}
            >
              {children}
            </Pressable>
          </RNHostView>
          <DropdownMenuPopup
            expanded={open}
            onDismissRequest={() => setOpen(false)}
            // Clipped popups come loose from what opened them near the bottom of the screen.
            properties={{ clippingEnabled: false }}
            modifiers={[verticalScroll()]}
          >
            <DropdownMenuGroup shapes={{ index: 0, count: 1 }}>
              {options.map((option, index) => (
                <SelectableDropdownMenuItem
                  key={option.value}
                  selected={option.value === value}
                  shapes={{ index, count: options.length }}
                  onClick={() => {
                    setOpen(false);
                    onChoose(option.value);
                  }}
                >
                  <SelectableDropdownMenuItem.Text>
                    <Text>{option.label}</Text>
                  </SelectableDropdownMenuItem.Text>
                  <SelectableDropdownMenuItem.SelectedLeadingIcon>
                    <Icon source={require('@expo/ui/assets/check.xml')} size={20} />
                  </SelectableDropdownMenuItem.SelectedLeadingIcon>
                </SelectableDropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuPopup>
        </Box>
      </Host>
    </View>
  );
}
