package domain

import (
	"encoding/json"
	"reflect"
	"strings"
	"testing"
)

func validAdvancedConfig() InstanceConfig {
	c := DefaultInstanceConfig()
	c.Name = "World rules test"
	c.Password = "example-password"
	c.BepInExEnabled = true
	return c
}
func TestAdvancedRulesLegacyMigration(t *testing.T) {
	c := validAdvancedConfig()
	c.ExtraArgs = []string{"-setkey", "skillgainrate 200", "-setkey", "nobuildingfall", "-some-other-arg", "x"}
	c.ApplyDefaults()
	if c.AdvancedRates["skillgainrate"] != 200 || !c.AdvancedFlags["nobuildingfall"] || !reflect.DeepEqual(c.ExtraArgs, []string{"-some-other-arg", "x"}) {
		t.Fatalf("migration failed: %#v %#v %#v", c.AdvancedRates, c.AdvancedFlags, c.ExtraArgs)
	}
	if err := c.Validate(); err != nil {
		t.Fatal(err)
	}
	c.ApplyDefaults()
	if len(c.AdvancedRates) != 1 || len(c.AdvancedFlags) != 1 {
		t.Fatal("migration not idempotent")
	}
	data, err := json.Marshal(c)
	if err != nil {
		t.Fatal(err)
	}
	var restored InstanceConfig
	if err = json.Unmarshal(data, &restored); err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(c.AdvancedRates, restored.AdvancedRates) || !reflect.DeepEqual(c.AdvancedFlags, restored.AdvancedFlags) {
		t.Fatal("persistence mismatch")
	}
}
func TestAdvancedRulesArgs(t *testing.T) {
	c := validAdvancedConfig()
	c.Modifiers.Combat = "hard"
	c.AdvancedRates = map[string]int{"staminarate": 0, "skillgainrate": 200, "worldlevel": 0}
	c.AdvancedFlags = map[string]bool{"nobuildingfall": true, "teleportall": false}
	c.ExtraArgs = []string{"-setkey", "skillgainrate 100"}
	c.ApplyDefaults()
	if err := c.Validate(); err != nil {
		t.Fatal(err)
	}
	args := c.BuildArgs("savedir")
	got := strings.Join(args, "|")
	for _, want := range []string{"-modifier|combat|hard", "-setkey|skillgainrate 200|-vui-worldrule|skillgainrate=200", "-vui-worldrule|staminarate=0", "-vui-worldrule|worldlevel=0", "-setkey|nobuildingfall|-vui-worldrule|nobuildingfall=on", "-vui-worldrule|teleportall=off"} {
		if !strings.Contains(got, want) {
			t.Fatalf("missing %q in %q", want, got)
		}
	}
	if strings.Contains(got, "skillgainrate 100") || strings.Contains(got, "-setkey|teleportall") {
		t.Fatalf("incorrect legacy/off launch args: %s", got)
	}
}
func TestAdvancedRulesValidation(t *testing.T) {
	cases := []struct {
		name string
		edit func(*InstanceConfig)
	}{
		{"unknown rate", func(c *InstanceConfig) { c.AdvancedRates = map[string]int{"defeated_eikthyr": 1} }},
		{"zero food", func(c *InstanceConfig) { c.AdvancedRates = map[string]int{"foodrate": 0} }},
		{"negative rate", func(c *InstanceConfig) { c.AdvancedRates = map[string]int{"staminarate": -1} }},
		{"world level high", func(c *InstanceConfig) { c.AdvancedRates = map[string]int{"worldlevel": 11} }},
		{"unknown flag", func(c *InstanceConfig) { c.AdvancedFlags = map[string]bool{"defeated_fader": true} }},
		{"conflict", func(c *InstanceConfig) { c.AdvancedFlags = map[string]bool{"noheavysnow": true, "allheavysnow": true} }},
		{"bepinex disabled", func(c *InstanceConfig) {
			c.BepInExEnabled = false
			c.AdvancedRates = map[string]int{"skillgainrate": 200}
		}},
		{"raw bypass", func(c *InstanceConfig) { c.ExtraArgs = []string{"-vui-worldrule", "defeated_fader=on"} }},
		{"invalid legacy", func(c *InstanceConfig) { c.ExtraArgs = []string{"-setkey", "skillgainrate -1"} }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			c := validAdvancedConfig()
			tc.edit(&c)
			if c.Validate() == nil {
				t.Fatal("invalid config accepted")
			}
		})
	}
}
func TestAdvancedRulesFalsePersists(t *testing.T) {
	c := validAdvancedConfig()
	c.AdvancedFlags = map[string]bool{"nobuildingfall": false}
	c.AdvancedRates = map[string]int{"staminarate": 0}
	data, _ := json.Marshal(c)
	var restored InstanceConfig
	if err := json.Unmarshal(data, &restored); err != nil {
		t.Fatal(err)
	}
	if value, exists := restored.AdvancedFlags["nobuildingfall"]; !exists || value {
		t.Fatal("explicit false lost")
	}
	if value, exists := restored.AdvancedRates["staminarate"]; !exists || value != 0 {
		t.Fatal("explicit zero lost")
	}
}

func TestStandardRuleArgsExplicitOffAndDefaults(t *testing.T) {
	c := validAdvancedConfig()
	want := []string{"-vui-worldbase", "preset=normal,nobuildcost=off,playerevents=off,passivemobs=off,nomap=off,fire=off"}
	if got := c.StandardRuleArgs(); !reflect.DeepEqual(got, want) {
		t.Fatalf("default standard rules: %#v", got)
	}
	c.Preset = "hard"
	c.Modifiers.Resources = "muchmore"
	c.SetKeys = []string{"nobuildcost", "fire"}
	want = []string{"-vui-worldbase", "preset=hard,resources=muchmore,nobuildcost=on,playerevents=off,passivemobs=off,nomap=off,fire=on"}
	if got := c.StandardRuleArgs(); !reflect.DeepEqual(got, want) {
		t.Fatalf("explicit standard rules: %#v", got)
	}
	c.SetKeys = []string{}
	if !strings.Contains(c.StandardRuleArgs()[1], "nobuildcost=off") {
		t.Fatal("unchecked key not explicitly removed")
	}
	c.BepInExEnabled = false
	if len(c.StandardRuleArgs()) != 0 {
		t.Fatal("vanilla instance should keep native arguments")
	}
	c.ExtraArgs = []string{"-vui-worldbase", "preset=normal"}
	if c.Validate() == nil {
		t.Fatal("managed argument bypass accepted")
	}
}
