// Local Server UI integration: only canonicalizes explicitly configured native
// world rules at game-world initialization. No client plugin or custom game
// mechanics. All unrelated world keys (including progression) are preserved.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Reflection;
using BepInEx;
using HarmonyLib;
using UnityEngine;

namespace ValheimUI.WorldRules
{
    [BepInPlugin("local.valheimui.worldrules", "Valheim UI Advanced World Rules", "1.1.0")]
    public sealed class Plugin : BaseUnityPlugin
    {
        private static readonly Dictionary<string,string> BaseRules = new Dictionary<string,string>(StringComparer.Ordinal);
        private static readonly Dictionary<string,string> Effective = new Dictionary<string,string>(StringComparer.Ordinal);
        private static readonly string[] StandardFlags = {"nobuildcost","playerevents","passivemobs","nomap","fire"};
        private static readonly Dictionary<string,string> Rules = new Dictionary<string,string>(StringComparer.Ordinal);
        private static readonly HashSet<string> Rates = new HashSet<string>(new string[] {
            "playerdamage","enemydamage","worldlevel","eventrate","resourcerate","staminarate",
            "adrenalinerate","eitrrate","durabilityrate","foodrate","movestaminarate","staminaregenrate",
            "skillgainrate","skillreductionrate","enemyspeedsize","enemyleveluprate","carryweightrate"
        }, StringComparer.Ordinal);
        private static readonly HashSet<string> Flags = new HashSet<string>(new string[] {
            "nocraftcost","noworkbench","allpiecesunlocked","allrecipesunlocked","dungeonbuild",
            "nobuildingfall","noheavysnow","allheavysnow","teleportall","noportals","nobossportals",
            "deathkeepequip","deathkeepinventory","deathdeleteitems","deathdeleteunequipped","deathskillsreset",
            "nopseudodrops","worldlevellockedtools"
        }, StringComparer.Ordinal);
        private static BepInEx.Logging.ManualLogSource Log;
        private static MethodInfo Add, Remove, Send;
        private Harmony _harmony;

        private void Awake()
        {
            Log = Logger;
            var args = Environment.GetCommandLineArgs();
            for (int i=0; i+1<args.Length; i++)
            {
                if (args[i] == "-vui-worldbase")
                {
                    foreach (var item in args[++i].Split(','))
                    {
                        var pair = item.Split(new char[]{'='},2);
                        if(pair.Length!=2) throw new ArgumentException("Malformed standard world rule");
                        BaseRules[pair[0]]=pair[1];
                    }
                    continue;
                }
                if (args[i] != "-vui-worldrule") continue;
                var kv = args[++i].Split(new char[] {'='}, 2);
                if (kv.Length!=2) throw new ArgumentException("Malformed advanced world rule");
                string key=kv[0], value=kv[1];
                int n;
                if (Rates.Contains(key))
                {
                    int lo=(key=="foodrate" || key=="carryweightrate" || key=="enemyspeedsize")?1:0;
                    int hi=key=="worldlevel"?10:key=="enemyspeedsize"?300:key=="carryweightrate"?2000:1000;
                    if (!Int32.TryParse(value,NumberStyles.None,CultureInfo.InvariantCulture,out n) || n<lo || n>hi)
                        throw new ArgumentException("Invalid world rate "+key);
                }
                else if (!Flags.Contains(key) || (value!="on" && value!="off"))
                    throw new ArgumentException("Invalid world flag "+key);
                Rules[key]=value;
            }
            if (Rules.Count==0 && BaseRules.Count==0) return;
            Add=AccessTools.Method(typeof(ZoneSystem),"GlobalKeyAdd",new Type[]{typeof(string),typeof(bool)});
            Remove=AccessTools.Method(typeof(ZoneSystem),"GlobalKeyRemove",new Type[]{typeof(string),typeof(bool)});
            Send=AccessTools.Method(typeof(ZoneSystem),"SendGlobalKeys",new Type[]{typeof(long)});
            var original=AccessTools.Method(typeof(ZoneSystem),"SetStartingGlobalKeys",new Type[]{typeof(bool)});
            if (Add==null || Remove==null || Send==null || original==null) throw new MissingMethodException("Valheim world rule API changed");
            _harmony=new Harmony("local.valheimui.worldrules");
            _harmony.Patch(original, new HarmonyMethod(typeof(Plugin),"BeforeStartingKeys"), new HarmonyMethod(typeof(Plugin),"AfterStartingKeys"));
            Logger.LogInfo("Advanced world rules configured: "+Rules.Count+"; awaiting world initialization");
        }

        private static string KeyName(string entry)
        {
            if (String.IsNullOrEmpty(entry)) return "";
            int sp=entry.IndexOf(' ');
            return (sp<0?entry:entry.Substring(0,sp)).ToLowerInvariant();
        }
        private static string Entry(string key,string value)
        {
            return value=="on"?key:key+" "+value;
        }
        private static bool NativeRule(string key)
        {
            GlobalKeys k;
            return Enum.TryParse<GlobalKeys>(key,true,out k) && (int)k>=0 && (int)k<40;
        }
        private static void Collect(IEnumerable<string> entries, HashSet<string> names)
        {
            foreach(var entry in entries)
            {
                string key=KeyName(entry);
                if(NativeRule(key)) names.Add(key);
            }
        }
        private static void Overlay(IEnumerable<string> entries, Dictionary<string,string> target)
        {
            foreach(var entry in entries)
            {
                string key=KeyName(entry);
                if(!NativeRule(key)) continue;
                int sp=entry.IndexOf(' ');
                target[key]=sp<0?"on":entry.Substring(sp+1);
            }
        }
        // Read the current game's own preset and slider definitions instead of
        // duplicating version-dependent difficulty tables. Only native rule
        // keys are eligible; world progress is never included.
        private static void ResolveStandard()
        {
            var presets=(KeyButton[])AccessTools.Field(typeof(ServerOptionsGUI),"m_presets").GetValue(null);
            var controls=(KeyUI[])AccessTools.Field(typeof(ServerOptionsGUI),"m_modifiers").GetValue(null);
            if(presets==null || controls==null) throw new InvalidOperationException("Native difficulty catalog unavailable");
            WorldPresets wanted;
            if(!Enum.TryParse<WorldPresets>(BaseRules["preset"],true,out wanted)) throw new ArgumentException("Invalid preset");
            KeyButton selected=null;
            var owned=new HashSet<string>(StringComparer.Ordinal);
            foreach(var p in presets)
            {
                Collect(p.m_keys,owned);
                Log.LogInfo("Native preset "+p.m_preset+": "+String.Join(",",p.m_keys.ToArray()));
                if(p.m_preset==wanted) selected=p;
            }
            if(selected==null && wanted!=WorldPresets.Normal) throw new InvalidOperationException("Native preset not found: "+wanted);
            var sliders=new Dictionary<string,KeySlider>(StringComparer.Ordinal);
            foreach(var control in controls)
            {
                var slider=control as KeySlider;
                if(slider==null) continue;
                sliders[slider.m_modifier.ToString().ToLowerInvariant()]=slider;
                var groupKeys=new HashSet<string>(StringComparer.Ordinal);
                foreach(var setting in slider.m_settings) Collect(setting.m_keys,groupKeys);
                owned.UnionWith(groupKeys);
                Log.LogInfo("Native slider "+slider.m_modifier+" controls: "+String.Join(",",new List<string>(groupKeys).ToArray()));
            }
            foreach(var k in StandardFlags) owned.Add(k);
            // Drop the saved preset marker so the game's original initializer
            // cannot reapply an obsolete preset after the explicit baseline.
            Effective["preset"]="off";
            foreach(var k in owned) Effective[k]="off";
            // Normal means no modifier keys: native Game.UpdateWorldRates
            // supplies default 100% and disabled flags. Dedicated-server
            // prefab slider initial indices are not the Normal difficulty.
            if(wanted!=WorldPresets.Normal && selected!=null) Overlay(selected.m_keys,Effective);
            foreach(var pair in BaseRules)
            {
                if(pair.Key=="preset" || Array.IndexOf(StandardFlags,pair.Key)>=0) continue;
                KeySlider slider;
                if(!sliders.TryGetValue(pair.Key,out slider)) throw new ArgumentException("Unknown modifier "+pair.Key);
                WorldModifierOption option;
                if(!Enum.TryParse<WorldModifierOption>(pair.Value,true,out option)) throw new ArgumentException("Invalid modifier value "+pair.Value);
                var group=new HashSet<string>(StringComparer.Ordinal);
                foreach(var setting in slider.m_settings) Collect(setting.m_keys,group);
                foreach(var k in group) Effective[k]="off";
                bool matched=false;
                foreach(var setting in slider.m_settings) if(setting.m_modifierValue==option)
                { Overlay(setting.m_keys,Effective);matched=true;break; }
                if(!matched) throw new ArgumentException("Modifier option unavailable "+pair.Key+"="+pair.Value);
                Log.LogInfo("Standard modifier "+pair.Key+" controls: "+String.Join(",",new List<string>(group).ToArray()));
            }
            foreach(var k in StandardFlags) Effective[k]=BaseRules[k];
            Log.LogInfo("Standard baseline: "+wanted+"; native managed keys="+owned.Count);
        }

        private static void Canonicalize(World world)
        {
            if (world==null || world.m_startingGlobalKeys==null) return;
            world.m_startingGlobalKeys.RemoveAll(delegate(string entry){return Effective.ContainsKey(KeyName(entry));});
            foreach (var kv in Effective)
                if(kv.Value!="off") world.m_startingGlobalKeys.Add(Entry(kv.Key,kv.Value));
        }

        private static void BeforeStartingKeys()
        {
            if (ZNet.instance==null || !ZNet.instance.IsServer()) return;
            Effective.Clear();
            if(BaseRules.Count>0)
            {
                try { ResolveStandard(); }
                catch(Exception ex)
                {
                    // Do not partially reset a world when a game update changes
                    // the native catalog. Explicit advanced keys remain usable.
                    Effective.Clear();
                    Log.LogError("Standard world baseline unavailable; retaining native rules: "+ex);
                }
            }
            foreach(var kv in Rules) Effective[kv.Key]=kv.Value;
            Canonicalize(ZNet.instance.GetWorld());
        }
        private static void AfterStartingKeys(ZoneSystem __instance, bool __0)
        {
            if (ZNet.instance==null || !ZNet.instance.IsServer()) return;
            var world=ZNet.instance.GetWorld();
            if (world==null) return;
            foreach (var kv in Effective)
            {
                Remove.Invoke(__instance,new object[]{kv.Key,false});
                if(kv.Value!="off") Add.Invoke(__instance,new object[]{Entry(kv.Key,kv.Value),false});
            }
            Canonicalize(world);
            if (__0) Send.Invoke(__instance,new object[]{0L});
            Log.LogInfo("Applied "+Effective.Count+" managed native world rules ("+Rules.Count+" advanced overrides).");
        }
    }
}
