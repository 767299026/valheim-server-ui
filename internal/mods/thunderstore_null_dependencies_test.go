package mods

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestPackageFromEmptyDependenciesJSON(t *testing.T) {
	entry := &indexEntry{raw: rawPackage{
		Name:  "Craft_Build_Smelt_Cook_Fuel_Pull_From_Containers",
		Owner: "ValheimPortMods",
		Versions: []rawVersion{
			{VersionNumber: "4.1.0", Dependencies: nil},
			{VersionNumber: "4.0.0", Dependencies: []string{"denikson-BepInExPack_Valheim-5.4.2360"}},
		},
	}}
	pkg := packageFrom(entry)
	if pkg.Versions[0].Dependencies == nil || len(pkg.Versions[0].Dependencies) != 0 {
		t.Fatalf("empty dependencies must be a non-nil []string: %#v", pkg.Versions[0].Dependencies)
	}
	if len(pkg.Versions[1].Dependencies) != 1 {
		t.Fatal("non-empty dependencies were lost")
	}
	data, err := json.Marshal(pkg)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), "\"dependencies\":[]") {
		t.Fatalf("empty dependencies serialized as null instead of []: %s", string(data))
	}
}
