package agent

import (
	"bytes"
	"context"
	_ "embed"
	"fmt"
	"os"
	"path/filepath"

	"github.com/jonasthim/valheim-server-ui/internal/domain"
)

//go:embed worldrules/ValheimUI.WorldRules.dll
var worldRulesBridge []byte

// PrepareAdvancedRules installs the tiny server-side bridge only when the
// instance explicitly manages native world rules. It receives its values in
// the generated launch args, so no stale config file can override a later
// launch. No client plugin is required.
func PrepareAdvancedRules(_ context.Context, id string, paths domain.InstancePaths, cfg domain.InstanceConfig) error {
	cfg.MigrateAdvancedRules()
	if !cfg.BepInExEnabled && !cfg.HasAdvancedRules() {
		return nil
	}
	if errs := cfg.ValidateAdvancedRules(); len(errs) > 0 {
		return domain.Validation(errs)
	}
	core := filepath.Join(paths.Server, "BepInEx", "core", "BepInEx.dll")
	if _, err := os.Stat(core); err != nil {
		if !cfg.HasAdvancedRules() && os.IsNotExist(err) {
			return nil
		}
		return fmt.Errorf("managed world rules require installed BepInEx: %w", err)
	}
	if len(worldRulesBridge) < 2 || string(worldRulesBridge[:2]) != "MZ" {
		return fmt.Errorf("invalid embedded advanced world rule bridge")
	}
	dir := filepath.Join(paths.Server, "BepInEx", "plugins", "Local-ValheimUIWorldRules")
	if err := os.MkdirAll(dir, 0755); err != nil {
		return err
	}
	path := filepath.Join(dir, "ValheimUI.WorldRules.dll")
	if old, err := os.ReadFile(path); err == nil && bytes.Equal(old, worldRulesBridge) {
		return nil
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, worldRulesBridge, 0644); err != nil {
		return err
	}
	if err := os.Rename(tmp, path); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	return nil
}
