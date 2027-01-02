use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};

#[derive(Default)]
pub struct CarSpecsState {
    index: Mutex<Option<HashMap<String, Vec<IndexModelEntry>>>>,
    models: Mutex<HashMap<String, Option<BTreeMap<String, GenerationData>>>>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct IndexModelEntry {
    pub model: String,
    pub slug: String,
    pub path: String,
    #[serde(default)]
    pub generations: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CarDimensions {
    pub length: String,
    pub width: String,
    pub height: String,
    pub wheelbase: String,
    pub weight: String,
    pub boot_space: String,
    pub number_of_seats: String,
    pub number_of_doors: String,
    pub vehicle_type: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CarChassis {
    pub manufacturing_country: String,
    pub engine_position: String,
    pub engine_layout: String,
    pub front_suspension: String,
    pub rear_suspension: String,
    pub front_brakes: String,
    pub rear_brakes: String,
    pub tire_width: String,
    pub tire_aspect_ratio: String,
    pub tire_diameter: String,
    pub approved_tires: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct GenerationSafety {
    pub airbags: Vec<i32>,
    pub euro_ncap_stars: Option<i32>,
    pub equipment_ids: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct GenerationMeta {
    pub dimensions: CarDimensions,
    pub chassis: CarChassis,
    pub safety: GenerationSafety,
    pub manufacturing_country: String,
    pub engine_position: String,
    pub engine_layout: String,
    pub length: String,
    pub width: String,
    pub height: String,
    pub wheelbase: String,
    pub weight: String,
    pub boot_space: String,
    pub number_of_seats: String,
    pub number_of_doors: String,
    pub vehicle_type: String,
    pub front_suspension: String,
    pub rear_suspension: String,
    pub front_brakes: String,
    pub rear_brakes: String,
    pub tire_width: String,
    pub tire_aspect_ratio: String,
    pub tire_diameter: String,
    pub approved_tires: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct EngineSpec {
    pub name: String,
    pub engine_code: String,
    pub engine_codes: Vec<String>,
    pub power_hp: String,
    pub power_kw: String,
    pub displacement_cc: String,
    pub torque_nm: String,
    pub fuel: String,
    pub cylinder_layout: String,
    pub number_of_cylinders: String,
    pub cylinders: String,
    pub aspiration: String,
    pub gearbox_type: String,
    pub gears: String,
    pub gearbox: String,
    pub drivetrain: String,
    pub year_start: String,
    pub year_end: String,
    pub euro_standard: String,
    pub fuel_combined_l100: String,
    pub fuel_city_l100: String,
    pub fuel_highway_l100: String,
    pub co2_gkm: String,
    pub top_speed_kmh: String,
    pub zero_to_hundred_s: String,
    pub fuel_tank_capacity_l: String,
    pub fuel_system: String,
    pub particulate_filter: String,
    pub ad_blue: bool,
    pub facelift: bool,
    pub facelift_name: String,
    pub weight: String,
    // Derived mapped fields matching Android CarSpecsRepository.kt
    pub mapped_fuel: String,
    pub mapped_gearbox: String,
    pub mapped_gears: String,
    pub mapped_drivetrain: String,
    pub mapped_cylinder_layout: String,
    pub mapped_cylinder_count: String,
    pub mapped_fuel_system: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct GenerationData {
    pub meta: GenerationMeta,
    pub engines: BTreeMap<String, Vec<EngineSpec>>,
}

fn brand_slug(brand: &str) -> String {
    let mut out = String::new();
    let mut last_underscore = true;
    for ch in brand.trim().chars() {
        let lower = ch.to_ascii_lowercase();
        let mapped = match lower {
            'ë' | 'é' | 'è' | 'ê' => 'e',
            'ä' | 'á' | 'à' | 'â' | 'ã' | 'ă' => 'a',
            'ö' | 'ó' | 'ò' | 'ô' => 'o',
            'ü' | 'ú' | 'ù' | 'û' => 'u',
            'ï' | 'í' | 'ì' | 'î' => 'i',
            'ș' | 'ş' => 's',
            'ț' | 'ţ' => 't',
            'ç' => 'c',
            'ñ' => 'n',
            c if c.is_ascii_alphanumeric() => c,
            _ => '_',
        };
        if mapped == '_' {
            if !last_underscore {
                out.push('_');
                last_underscore = true;
            }
        } else {
            out.push(mapped);
            last_underscore = false;
        }
    }
    out.trim_matches('_').to_string()
}

fn format_brand_name(slug: &str) -> String {
    match slug {
        "alfa_romeo" => "Alfa Romeo".to_string(),
        "aston_martin" => "Aston Martin".to_string(),
        "bmw" => "BMW".to_string(),
        "byd" => "BYD".to_string(),
        "citroen" => "Citroën".to_string(),
        "ds" => "DS".to_string(),
        "gmc" => "GMC".to_string(),
        "land_rover" => "Land Rover".to_string(),
        "mercedes_benz" => "Mercedes-Benz".to_string(),
        "mg" => "MG".to_string(),
        "mini" => "MINI".to_string(),
        "rolls_royce" => "Rolls-Royce".to_string(),
        "tvr" => "TVR".to_string(),
        _ => slug
            .split('_')
            .filter(|w| !w.is_empty())
            .map(|w| {
                let mut chars = w.chars();
                match chars.next() {
                    Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
                    None => String::new(),
                }
            })
            .collect::<Vec<_>>()
            .join(" "),
    }
}

fn as_str(val: Option<&Value>) -> String {
    match val {
        Some(Value::String(s)) => s.trim().to_string(),
        Some(Value::Number(n)) => n.to_string(),
        Some(Value::Bool(b)) => b.to_string(),
        _ => String::new(),
    }
}

fn map_fuel_type(raw: &str) -> String {
    let s = raw.to_ascii_lowercase();
    if s.contains("diesel") {
        "Diesel"
    } else if s.contains("electric") && !s.contains("hybrid") {
        "Electric"
    } else if s.contains("hybrid") {
        "Hybrid"
    } else if s.contains("lpg") || s.contains("liquefied petroleum") {
        "LPG"
    } else if s.contains("cng") || s.contains("natural gas") {
        "CNG"
    } else if s.contains("hydrogen") {
        "Hydrogen"
    } else if s.contains("gasoline") || s.contains("petrol") || s.contains("benz") {
        "Petrol"
    } else {
        ""
    }
    .to_string()
}

fn map_gearbox_type(raw: &str) -> String {
    let s = raw.to_ascii_lowercase();
    if s.contains("cvt") {
        "CVT"
    } else if s.contains("dct")
        || s.contains("dsg")
        || s.contains("dual")
        || s.contains("s-tronic")
        || s.contains("stronic")
        || s.contains("pdk")
    {
        "DCT"
    } else if s.contains("amt") || s.contains("robot") {
        "AMT"
    } else if s.contains("manual") {
        "Manual"
    } else if s.contains("auto") || s.contains("tiptronic") {
        "Automatic"
    } else {
        ""
    }
    .to_string()
}

fn extract_gears(raw: &str) -> String {
    let lower = raw.to_ascii_lowercase();
    if let Some(pos) = lower.find("speed") {
        let prefix = lower[..pos].trim_end_matches(|c: char| c == ' ' || c == '-');
        let digits: String = prefix
            .chars()
            .rev()
            .take_while(|c| c.is_ascii_digit())
            .collect::<String>()
            .chars()
            .rev()
            .collect();
        return digits;
    }
    String::new()
}

fn map_drivetrain(raw: &str) -> String {
    let s = raw.to_ascii_lowercase();
    if s.contains("all") || s.contains("4wd") || s.contains("awd") || s.contains("4x4") {
        "AWD"
    } else if s.contains("rear") || s.contains("rwd") {
        "RWD"
    } else if s.contains("front") || s.contains("fwd") {
        "FWD"
    } else {
        ""
    }
    .to_string()
}

fn map_cylinder_layout(raw: &str) -> String {
    let s = raw.to_ascii_uppercase();
    if s.starts_with('L') || s.starts_with('I') {
        "Inline"
    } else if s.starts_with('V') {
        "V"
    } else if s.starts_with('W') {
        "W"
    } else if s.starts_with('B') || s.starts_with('H') {
        "Boxer"
    } else {
        ""
    }
    .to_string()
}

fn map_fuel_system(raw: &str, mapped_fuel: &str) -> String {
    let s = raw.to_ascii_lowercase();
    if s.is_empty() {
        return String::new();
    }
    match mapped_fuel {
        "Diesel" => {
            if s.contains("common rail") {
                "Common Rail"
            } else if s.contains("pumpe") || s.contains("unit injector") || s.contains("pd") {
                "Pumpe Duse"
            } else if s.contains("pump") || s.contains("indirect") {
                "Injection Pump"
            } else {
                ""
            }
        }
        "Petrol" | "LPG" => {
            if s.contains("direct") || s.contains("fsi") || s.contains("gdi") {
                "Direct Injection"
            } else if s.contains("multipoint")
                || s.contains("multi-point")
                || s.contains("multi point")
                || s.contains("mpi")
            {
                "Multi Point Injection"
            } else if s.contains("single") {
                "Single Point Injection"
            } else if s.contains("carburetor") || s.contains("carburettor") {
                "Carburetor"
            } else {
                ""
            }
        }
        _ => "",
    }
    .to_string()
}

fn is_valid_fuel_system(s: &str) -> bool {
    matches!(
        s,
        "Carburetor"
            | "Single Point Injection"
            | "Multi Point Injection"
            | "Direct Injection"
            | "Injection Pump"
            | "Pumpe Duse"
            | "Common Rail"
    )
}

fn parse_engine_codes(val: Option<&Value>) -> Vec<String> {
    match val {
        Some(Value::Array(arr)) => arr
            .iter()
            .map(|v| as_str(Some(v)))
            .filter(|s| !s.is_empty())
            .collect(),
        Some(Value::String(s)) => {
            let trimmed = s.trim();
            if trimmed.is_empty() {
                Vec::new()
            } else {
                vec![trimmed.to_string()]
            }
        }
        _ => Vec::new(),
    }
}

fn parse_safety(val: Option<&Value>) -> GenerationSafety {
    let Some(obj) = val.and_then(|v| v.as_object()) else {
        return GenerationSafety::default();
    };
    let mut airbags: Vec<i32> = obj
        .get("airbags")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|v| v.as_i64().map(|n| n as i32))
                .filter(|&n| n > 0)
                .collect()
        })
        .unwrap_or_default();
    airbags.sort();
    airbags.dedup();

    let euro_ncap_stars = obj
        .get("euroncapStars")
        .and_then(|v| v.as_i64())
        .map(|n| n as i32)
        .filter(|&n| (1..=5).contains(&n));

    let mut equipment_ids = Vec::new();
    let mappings = [
        ("abs", "safety_abs"),
        ("esp", "safety_esp"),
        ("tractionControl", "safety_asr"),
        ("tpms", "safety_tpms"),
        ("isofix", "safety_isofix"),
        ("laneAssist", "safety_lane_assist"),
        ("aeb", "safety_aeb"),
        ("blindSpot", "safety_blind_spot"),
        ("adaptiveCruise", "safety_adaptive_cruise"),
    ];
    for (json_key, eq_id) in mappings {
        if obj.get(json_key).and_then(|v| v.as_bool()) == Some(true) {
            equipment_ids.push(eq_id.to_string());
        }
    }

    GenerationSafety {
        airbags,
        euro_ncap_stars,
        equipment_ids,
    }
}

fn parse_engines_map(eng_map: Option<&serde_json::Map<String, Value>>) -> BTreeMap<String, Vec<EngineSpec>> {
    let mut engines = BTreeMap::new();
    if let Some(eng_map) = eng_map {
        for (badge, val) in eng_map {
            let Some(arr) = val.as_array() else { continue };
            let specs: Vec<EngineSpec> = arr
                .iter()
                .filter_map(|item| item.as_object())
                .map(|o| {
                    let fuel = as_str(o.get("fuel"));
                    let mapped_fuel = if fuel.is_empty() {
                        String::new()
                    } else {
                        map_fuel_type(&fuel)
                    };
                    let gearbox_type = as_str(o.get("gearboxType"));
                    let gearbox = as_str(o.get("gb"));
                    let gears = as_str(o.get("gears"));
                    let drivetrain = as_str(o.get("drv"));
                    let cylinder_layout = as_str(o.get("cylinderLayout"));
                    let cylinders = as_str(o.get("cyl"));
                    let number_of_cylinders = as_str(o.get("numberOfCylinders"));
                    let fuel_system = as_str(o.get("fsys"));
                    let engine_codes = parse_engine_codes(o.get("engineCode"));

                    let mapped_gearbox = if gearbox_type.is_empty() {
                        map_gearbox_type(&gearbox)
                    } else {
                        gearbox_type.clone()
                    };
                    let mapped_gears = if gears.is_empty() {
                        extract_gears(&gearbox)
                    } else {
                        gears.clone()
                    };
                    let mapped_drivetrain = match drivetrain.as_str() {
                        "FWD" | "RWD" | "AWD" => drivetrain.clone(),
                        _ => map_drivetrain(&drivetrain),
                    };
                    let mapped_cylinder_layout = match cylinder_layout.as_str() {
                        "Inline" | "V" | "W" | "Boxer" => cylinder_layout.clone(),
                        _ => map_cylinder_layout(&cylinders),
                    };
                    let mapped_cylinder_count = if number_of_cylinders.is_empty() {
                        cylinders.chars().filter(|c| c.is_ascii_digit()).collect()
                    } else {
                        number_of_cylinders.clone()
                    };
                    let mapped_fuel_system = if is_valid_fuel_system(&fuel_system) {
                        fuel_system.clone()
                    } else {
                        map_fuel_system(&fuel_system, &mapped_fuel)
                    };

                    EngineSpec {
                        name: as_str(o.get("name")),
                        engine_code: engine_codes.join(", "),
                        engine_codes,
                        power_hp: as_str(o.get("hp")),
                        power_kw: as_str(o.get("kw")),
                        displacement_cc: as_str(o.get("cc")),
                        torque_nm: as_str(o.get("tq")),
                        fuel,
                        cylinder_layout,
                        number_of_cylinders,
                        cylinders,
                        aspiration: as_str(o.get("aspiration")),
                        gearbox_type,
                        gears,
                        gearbox,
                        drivetrain,
                        year_start: as_str(o.get("y0")),
                        year_end: as_str(o.get("y1")),
                        euro_standard: as_str(o.get("euro")),
                        fuel_combined_l100: as_str(o.get("comb")),
                        fuel_city_l100: as_str(o.get("city")),
                        fuel_highway_l100: as_str(o.get("hwy")),
                        co2_gkm: as_str(o.get("co2")),
                        top_speed_kmh: as_str(o.get("top")),
                        zero_to_hundred_s: as_str(o.get("acc")),
                        fuel_tank_capacity_l: as_str(o.get("tank")),
                        fuel_system,
                        particulate_filter: as_str(o.get("particulateFilter")),
                        ad_blue: o.get("adBlue").and_then(|v| v.as_bool()).unwrap_or(false),
                        facelift: o.get("facelift").and_then(|v| v.as_bool()).unwrap_or(false),
                        facelift_name: as_str(o.get("faceliftName")),
                        weight: as_str(o.get("weight")),
                        mapped_fuel,
                        mapped_gearbox,
                        mapped_gears,
                        mapped_drivetrain,
                        mapped_cylinder_layout,
                        mapped_cylinder_count,
                        mapped_fuel_system,
                    }
                })
                .collect();
            engines.insert(badge.clone(), specs);
        }
    }
    engines
}

fn parse_generation(gen_val: &Value) -> GenerationData {
    let phases_arr = gen_val.get("phases").and_then(|v| v.as_array());
    let first_phase = phases_arr
        .and_then(|arr| arr.first())
        .and_then(|v| v.as_object());

    let safety = parse_safety(
        first_phase
            .and_then(|p| p.get("safety"))
            .or_else(|| gen_val.get("safety")),
    );
    let direct_body_styles = gen_val.get("bodyStyles").and_then(|v| v.as_array());
    let first_bs = first_phase
        .and_then(|p| p.get("bodyStyles"))
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .and_then(|v| v.as_object())
        .or_else(|| {
            direct_body_styles
                .and_then(|arr| arr.first())
                .and_then(|v| v.as_object())
        });

    let dims_obj = first_bs
        .and_then(|bs| bs.get("dimensions"))
        .and_then(|v| v.as_object())
        .or_else(|| gen_val.get("dimensions").and_then(|v| v.as_object()));
    let chassis_obj = first_bs
        .and_then(|bs| bs.get("chassis"))
        .and_then(|v| v.as_object())
        .or_else(|| gen_val.get("chassis").and_then(|v| v.as_object()));

    let mut engines: BTreeMap<String, Vec<EngineSpec>> = BTreeMap::new();
    if let Some(p_arr) = phases_arr {
        if !p_arr.is_empty() {
            for p_val in p_arr {
                if let Some(p_obj) = p_val.as_object() {
                    if let Some(bs_arr) = p_obj.get("bodyStyles").and_then(|v| v.as_array()) {
                        for bs_val in bs_arr {
                            if let Some(bs_obj) = bs_val.as_object() {
                                let bs_engines = parse_engines_map(
                                    bs_obj.get("engines").and_then(|v| v.as_object()),
                                );
                                for (badge, specs) in bs_engines {
                                    engines.entry(badge).or_default().extend(specs);
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if engines.is_empty() {
        if let Some(bs_arr) = direct_body_styles {
            if !bs_arr.is_empty() {
                for bs_val in bs_arr {
                    if let Some(bs_obj) = bs_val.as_object() {
                        let bs_engines = parse_engines_map(bs_obj.get("engines").and_then(|v| v.as_object()));
                        for (badge, specs) in bs_engines {
                            engines.entry(badge).or_default().extend(specs);
                        }
                    }
                }
            }
        }
    }
    if engines.is_empty() {
        let legacy_engines = gen_val
            .get("engines")
            .and_then(|v| v.as_object())
            .or_else(|| gen_val.as_object());
        engines = parse_engines_map(legacy_engines);
    }

    let fallback_weight = {
        let dw = as_str(dims_obj.and_then(|d| d.get("weight")));
        if !dw.is_empty() {
            dw
        } else {
            engines
                .values()
                .flatten()
                .find(|e| !e.weight.is_empty())
                .map(|e| e.weight.clone())
                .unwrap_or_default()
        }
    };

    let dimensions = CarDimensions {
        length: as_str(dims_obj.and_then(|d| d.get("length"))),
        width: as_str(dims_obj.and_then(|d| d.get("width"))),
        height: as_str(dims_obj.and_then(|d| d.get("height"))),
        wheelbase: as_str(dims_obj.and_then(|d| d.get("wheelbase"))),
        weight: fallback_weight,
        boot_space: as_str(dims_obj.and_then(|d| d.get("bootSpace"))),
        number_of_seats: {
            let v = as_str(first_bs.and_then(|b| b.get("numberOfSeats")));
            if v.is_empty() { as_str(dims_obj.and_then(|d| d.get("numberOfSeats"))) } else { v }
        },
        number_of_doors: {
            let v = as_str(first_bs.and_then(|b| b.get("numberOfDoors")));
            if v.is_empty() { as_str(dims_obj.and_then(|d| d.get("numberOfDoors"))) } else { v }
        },
        vehicle_type: {
            let v = as_str(first_bs.and_then(|b| b.get("type")));
            if !v.is_empty() {
                v
            } else {
                let d = as_str(dims_obj.and_then(|d| d.get("vehicleType")));
                if d.is_empty() { as_str(gen_val.get("vehicleType")) } else { d }
            }
        },
    };

    let first_country = first_phase
        .and_then(|p| p.get("manufacturingCountries"))
        .or_else(|| gen_val.get("manufacturingCountries"))
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .map(|v| as_str(Some(v)))
        .unwrap_or_default();

    let tires_arr = chassis_obj.and_then(|c| c.get("tires")).and_then(|v| v.as_array());
    let first_tire = tires_arr
        .and_then(|arr| arr.first())
        .and_then(|v| v.as_object());
    let mut approved_tires: Vec<String> = Vec::new();
    if let Some(arr) = tires_arr {
        for item in arr {
            if let Some(obj) = item.as_object() {
                let raw = as_str(obj.get("raw"));
                let formatted = if !raw.is_empty() {
                    raw
                } else {
                    let w = as_str(obj.get("width"));
                    let r = as_str(obj.get("aspectRatio"));
                    let d = as_str(obj.get("diameter"));
                    if !w.is_empty() && !r.is_empty() && !d.is_empty() {
                        format!("{w}/{r} R{d}")
                    } else {
                        String::new()
                    }
                };
                if !formatted.is_empty() && !approved_tires.contains(&formatted) {
                    approved_tires.push(formatted);
                }
            }
        }
    }

    let engine_layout = {
        let v = as_str(gen_val.get("engineLayout"));
        if v.is_empty() {
            as_str(gen_val.get("engineOrientation"))
        } else {
            v
        }
    };

    let chassis = CarChassis {
        manufacturing_country: first_country,
        engine_position: as_str(gen_val.get("enginePosition")),
        engine_layout,
        front_suspension: as_str(chassis_obj.and_then(|c| c.get("frontSuspension"))),
        rear_suspension: as_str(chassis_obj.and_then(|c| c.get("rearSuspension"))),
        front_brakes: as_str(chassis_obj.and_then(|c| c.get("frontBrakes"))),
        rear_brakes: as_str(chassis_obj.and_then(|c| c.get("rearBrakes"))),
        tire_width: as_str(first_tire.and_then(|t| t.get("width"))),
        tire_aspect_ratio: as_str(first_tire.and_then(|t| t.get("aspectRatio"))),
        tire_diameter: as_str(first_tire.and_then(|t| t.get("diameter"))),
        approved_tires,
    };

    let meta = GenerationMeta {
        manufacturing_country: chassis.manufacturing_country.clone(),
        engine_position: chassis.engine_position.clone(),
        engine_layout: chassis.engine_layout.clone(),
        length: dimensions.length.clone(),
        width: dimensions.width.clone(),
        height: dimensions.height.clone(),
        wheelbase: dimensions.wheelbase.clone(),
        weight: dimensions.weight.clone(),
        boot_space: dimensions.boot_space.clone(),
        number_of_seats: dimensions.number_of_seats.clone(),
        number_of_doors: dimensions.number_of_doors.clone(),
        vehicle_type: dimensions.vehicle_type.clone(),
        front_suspension: chassis.front_suspension.clone(),
        rear_suspension: chassis.rear_suspension.clone(),
        front_brakes: chassis.front_brakes.clone(),
        rear_brakes: chassis.rear_brakes.clone(),
        tire_width: chassis.tire_width.clone(),
        tire_aspect_ratio: chassis.tire_aspect_ratio.clone(),
        tire_diameter: chassis.tire_diameter.clone(),
        approved_tires: chassis.approved_tires.clone(),
        dimensions,
        chassis,
        safety,
    };

    GenerationData { meta, engines }
}

fn find_dataset_root(app: &AppHandle) -> Option<PathBuf> {
    let mut candidates = Vec::new();
    if let Ok(res_dir) = app.path().resource_dir() {
        candidates.push(res_dir.join("public").join("cars"));
        candidates.push(res_dir.join("cars"));
        candidates.push(res_dir.join("public"));
        candidates.push(res_dir);
    }
    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.join("public").join("cars"));
        candidates.push(cwd.join("..").join("public").join("cars"));
        candidates.push(cwd.join("dist").join("cars"));
        candidates.push(cwd.join("..").join("dist").join("cars"));
        candidates.push(cwd.join("public"));
        candidates.push(cwd.join("..").join("public"));
        candidates.push(cwd.join("dist"));
        candidates.push(cwd.join("..").join("dist"));
    }
    candidates.into_iter().find(|p| p.join("index.json").exists())
}

fn load_index_cached(
    app: &AppHandle,
    state: &CarSpecsState,
) -> Result<HashMap<String, Vec<IndexModelEntry>>, String> {
    if let Ok(guard) = state.index.lock() {
        if let Some(ref cached) = *guard {
            return Ok(cached.clone());
        }
    }

    let root = find_dataset_root(app).ok_or_else(|| "Dataset index.json not found on disk.".to_string())?;
    let raw = fs::read_to_string(root.join("index.json"))
        .map_err(|e| format!("Failed to read index.json: {e}"))?;
    let parsed: HashMap<String, Vec<IndexModelEntry>> =
        serde_json::from_str(&raw).map_err(|e| format!("Failed to parse index.json: {e}"))?;

    if let Ok(mut guard) = state.index.lock() {
        *guard = Some(parsed.clone());
    }
    Ok(parsed)
}

#[tauri::command]
pub fn specs_get_brands(app: AppHandle, state: State<'_, CarSpecsState>) -> Result<Vec<String>, String> {
    let index = load_index_cached(&app, &state)?;
    let mut seen = HashSet::new();
    let mut brands = Vec::with_capacity(index.len());
    for key in index.keys() {
        let name = format_brand_name(key);
        if seen.insert(name.clone()) {
            brands.push(name);
        }
    }
    brands.sort_by(|a, b| a.to_lowercase().cmp(&b.to_lowercase()));
    Ok(brands)
}

#[tauri::command]
pub fn specs_get_models(
    app: AppHandle,
    state: State<'_, CarSpecsState>,
    brand: String,
) -> Result<Vec<String>, String> {
    let slug = brand_slug(&brand);
    if slug.is_empty() {
        return Ok(Vec::new());
    }
    let index = load_index_cached(&app, &state)?;
    let mut models: Vec<String> = index
        .get(&slug)
        .map(|entries| entries.iter().map(|e| e.model.clone()).collect())
        .unwrap_or_default();
    models.sort_by(|a, b| a.to_lowercase().cmp(&b.to_lowercase()));
    Ok(models)
}

#[tauri::command]
pub fn specs_load_model(
    app: AppHandle,
    state: State<'_, CarSpecsState>,
    brand: String,
    model: String,
) -> Result<Option<BTreeMap<String, GenerationData>>, String> {
    let b_slug = brand_slug(&brand);
    if b_slug.is_empty() || model.trim().is_empty() {
        return Ok(None);
    }
    let cache_key = format!("{}::{}", b_slug, model.trim().to_ascii_lowercase());
    if let Ok(guard) = state.models.lock() {
        if let Some(cached) = guard.get(&cache_key) {
            return Ok(cached.clone());
        }
    }

    let root = find_dataset_root(&app).ok_or_else(|| "Dataset root not found on disk.".to_string())?;
    let index = load_index_cached(&app, &state)?;
    let target_lower = model.trim().to_ascii_lowercase();
    let target_slug = brand_slug(&model);

    let rel_path = index
        .get(&b_slug)
        .and_then(|entries| {
            entries.iter().find(|e| {
                e.model.to_ascii_lowercase() == target_lower || e.slug.to_ascii_lowercase() == target_slug
            })
        })
        .map(|e| e.path.clone())
        .unwrap_or_else(|| format!("data/{b_slug}/{target_slug}.json"));

    let full_path = root.join(rel_path.trim_start_matches('/'));
    if !full_path.exists() {
        if let Ok(mut guard) = state.models.lock() {
            guard.insert(cache_key, None);
        }
        return Ok(None);
    }

    let raw = fs::read_to_string(&full_path)
        .map_err(|e| format!("Failed to read model JSON: {e}"))?;
    let parsed: Value = serde_json::from_str(&raw)
        .map_err(|e| format!("Failed to parse model JSON: {e}"))?;

    let gens_obj = parsed
        .get("generations")
        .and_then(|v| v.as_object())
        .or_else(|| parsed.as_object());

    let mut result = BTreeMap::new();
    if let Some(gens) = gens_obj {
        for (gen_name, gen_val) in gens {
            if gen_val.is_object() {
                result.insert(gen_name.clone(), parse_generation(gen_val));
            }
        }
    }

    let output = if result.is_empty() { None } else { Some(result) };
    if let Ok(mut guard) = state.models.lock() {
        guard.insert(cache_key, output.clone());
    }
    Ok(output)
}
