package domain

import (
	"fmt"
	"sort"
	"strconv"
	"strings"
)

// Bounds are manager safety limits, not an exhaustive list of game limits.
var AdvancedRateBounds = map[string][2]int{
	"playerdamage": {0, 1000}, "enemydamage": {0, 1000}, "worldlevel": {0, 10},
	"eventrate": {0, 1000}, "resourcerate": {0, 1000},
	"staminarate": {0, 1000}, "adrenalinerate": {0, 1000}, "eitrrate": {0, 1000},
	"durabilityrate": {0, 1000}, "foodrate": {1, 1000},
	"movestaminarate": {0, 1000}, "staminaregenrate": {0, 1000},
	"skillgainrate": {0, 1000}, "skillreductionrate": {0, 1000},
	"enemyspeedsize": {1, 300}, "enemyleveluprate": {0, 1000}, "carryweightrate": {1, 2000},
}
var AdvancedFlagNames = []string{
	"nocraftcost", "noworkbench", "allpiecesunlocked", "allrecipesunlocked",
	"dungeonbuild", "nobuildingfall", "noheavysnow", "allheavysnow",
	"teleportall", "noportals", "nobossportals", "deathkeepequip",
	"deathkeepinventory", "deathdeleteitems", "deathdeleteunequipped", "deathskillsreset",
	"nopseudodrops", "worldlevellockedtools",
}

func (c InstanceConfig) HasAdvancedRules() bool {
	return len(c.AdvancedRates)+len(c.AdvancedFlags) > 0
}

// Migrate only recognized, valid legacy -setkey pairs. Preserve unknown and
// malformed args for the ordinary reserved-flag validator to reject.
func (c *InstanceConfig) MigrateAdvancedRules() {
	if len(c.ExtraArgs) == 0 {
		return
	}
	out := make([]string, 0, len(c.ExtraArgs))
	rates := make(map[string]int, len(c.AdvancedRates))
	for k, v := range c.AdvancedRates {
		rates[k] = v
	}
	flags := make(map[string]bool, len(c.AdvancedFlags))
	for k, v := range c.AdvancedFlags {
		flags[k] = v
	}
	for i := 0; i < len(c.ExtraArgs); i++ {
		if strings.EqualFold(c.ExtraArgs[i], "-setkey") && i+1 < len(c.ExtraArgs) {
			parts := strings.Fields(c.ExtraArgs[i+1])
			if len(parts) == 2 {
				key := strings.ToLower(parts[0])
				val, err := strconv.Atoi(parts[1])
				bounds, ok := AdvancedRateBounds[key]
				if ok && err == nil && val >= bounds[0] && val <= bounds[1] {
					if _, exists := rates[key]; !exists {
						rates[key] = val
					}
					i++
					continue
				}
			}
			if len(parts) == 1 && contains(AdvancedFlagNames, strings.ToLower(parts[0])) {
				key := strings.ToLower(parts[0])
				if _, exists := flags[key]; !exists {
					flags[key] = true
				}
				i++
				continue
			}
		}
		out = append(out, c.ExtraArgs[i])
	}
	if len(rates) > 0 {
		c.AdvancedRates = rates
	}
	if len(flags) > 0 {
		c.AdvancedFlags = flags
	}
	c.ExtraArgs = out
}

func (c InstanceConfig) ValidateAdvancedRules() []FieldError {
	var errors []FieldError
	add := func(field, msg string) { errors = append(errors, FieldError{Field: field, Message: msg}) }
	if c.HasAdvancedRules() && !c.BepInExEnabled {
		add("advanced_rates", "高级规则需要启用服务端 BepInEx")
	}
	for k, v := range c.AdvancedRates {
		b, ok := AdvancedRateBounds[k]
		if !ok {
			add("advanced_rates."+k, "不支持的世界倍率")
			continue
		}
		if v < b[0] || v > b[1] {
			add("advanced_rates."+k, fmt.Sprintf("请输入 %d–%d 的整数", b[0], b[1]))
		}
	}
	for k := range c.AdvancedFlags {
		if !contains(AdvancedFlagNames, k) {
			add("advanced_flags."+k, "不支持的世界开关")
		}
	}
	for _, group := range [][]string{
		{"noheavysnow", "allheavysnow"},
		{"noportals", "teleportall", "nobossportals"},
		{"deathkeepinventory", "deathdeleteitems", "deathdeleteunequipped"},
		{"deathkeepequip", "deathdeleteitems", "deathkeepinventory"},
	} {
		n := 0
		for _, k := range group {
			if c.AdvancedFlags[k] {
				n++
			}
		}
		if n > 1 {
			for _, k := range group {
				if c.AdvancedFlags[k] {
					add("advanced_flags."+k, "与另一项明确开启的世界规则冲突")
				}
			}
		}
	}
	return errors
}

// The bridge applies explicit on/off and numeric values after the game's
// presets and historical starting keys; the native setkey is retained for
// positive values. Never accept arbitrary progression keys here.
func (c InstanceConfig) AdvancedRuleArgs() []string {
	var keys []string
	for k := range c.AdvancedRates {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var args []string
	for _, k := range keys {
		v := strconv.Itoa(c.AdvancedRates[k])
		args = append(args, "-setkey", k+" "+v, "-vui-worldrule", k+"="+v)
	}
	keys = nil
	for k := range c.AdvancedFlags {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		v := "off"
		if c.AdvancedFlags[k] {
			v = "on"
			args = append(args, "-setkey", k)
		}
		args = append(args, "-vui-worldrule", k+"="+v)
	}
	return args
}

// StandardRuleArgs specifies a complete ordinary rules baseline for the local
// bridge. Empty preset means normal; omitted modifier means selected preset.
// Vanilla-only instances keep native launch semantics.
func (c InstanceConfig) StandardRuleArgs() []string {
	if !c.BepInExEnabled {
		return nil
	}
	preset := c.Preset
	if preset == "" {
		preset = "normal"
	}
	parts := []string{"preset=" + preset}
	for _, key := range ModifierOrder {
		if v := c.Modifiers.get(key); v != "" {
			parts = append(parts, key+"="+v)
		}
	}
	for _, key := range SetKeys {
		v := "off"
		if contains(c.SetKeys, key) {
			v = "on"
		}
		parts = append(parts, key+"="+v)
	}
	return []string{"-vui-worldbase", strings.Join(parts, ",")}
}
