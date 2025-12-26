"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SubscriptionDialog } from "@/components/subscription/subscription-gate"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Cloud,
  CloudRain,
  Sun,
  Wind,
  Droplets,
  Thermometer,
  AlertTriangle,
  Navigation,
  Loader2,
  Calendar,
  Languages,
  MapPin,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface WeatherData {
  current: {
    temp: number
    humidity: number
    windSpeed: number
    description: string
    icon: string
    rainfall: number
  }
  forecast: Array<{
    date: string
    tempMin: number
    tempMax: number
    humidity: number
    windSpeed: number
    rainfall: number
    icon: string
    description: string
  }>
  timestamp: string
}

interface AdviceItem {
  text: string
  type: "safe" | "caution" | "danger"
}

type CropType = "maize" | "groundnuts" | "soyabeans" | "tobacco" | "sweetpotatoes"

type Language = "en" | "ny"

interface Translations {
  header: {
    dashboard: string
    location: string
    lastUpdated: string
    at: string
  }
  current: {
    title: string
    temperature: string
    rainfall: string
    humidity: string
    windSpeed: string
  }
  weekly: {
    title: string
    subtitle: string
    avgTemp: string
    totalRain: string
    avgHumidity: string
    avgWind: string
    rainyDays: string
  }
  forecast: {
    title: string
    selectDay: string
  }
  farming: {
    title: string
    selectCrop: string
    toggleLabel: string
    hiddenMessage: string
    crops: {
      maize: string
      groundnuts: string
      soyabeans: string
      tobacco: string
      sweetpotatoes: string
    }
  }
  travel: {
    title: string
    toggleLabel: string
    hiddenMessage: string
  }
  days: string[]
  months: string[]
}

const translations: Record<Language, Translations> = {
  en: {
    header: {
      dashboard: "Agricultural Weather Dashboard",
      location: "Santhe, Kasungu District",
      lastUpdated: "Last updated",
      at: "at",
    },
    current: {
      title: "Current Weather",
      temperature: "Temperature",
      rainfall: "Rainfall",
      humidity: "Humidity",
      windSpeed: "Wind Speed",
    },
    weekly: {
      title: "Weekly Field Outlook",
      subtitle: "Weather window",
      avgTemp: "Average temperature",
      totalRain: "Total rainfall",
      avgHumidity: "Average humidity",
      avgWind: "Average wind speed",
      rainyDays: "Rainy days",
    },
    forecast: {
      title: "5-Day Weather Forecast",
      selectDay: "Select a day to see detailed farming advice and travel guidance",
    },
    farming: {
      title: "Farming Advice",
      selectCrop: "Select Your Crop for Specific Advice",
      toggleLabel: "Show farming advice",
      hiddenMessage: "Farming advice hidden. Toggle the switch to view tailored recommendations.",
      crops: {
        maize: "Maize",
        groundnuts: "Groundnuts",
        soyabeans: "Soya Beans",
        tobacco: "Tobacco",
        sweetpotatoes: "Sweet Potatoes",
      },
    },
    travel: {
      title: "Travel & Safety Guidance",
      toggleLabel: "Show travel guidance",
      hiddenMessage: "Travel guidance hidden. Toggle the switch to review safety recommendations.",
    },
    days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    months: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
  },
  ny: {
    header: {
      dashboard: "Chidziwitso cha Nyengo ya Ulimi",
      location: "Santhe, Boma la Kasungu",
      lastUpdated: "Kusinthidwa komaliza",
      at: "nthawi ya",
    },
    current: {
      title: "Nyengo Yapano",
      temperature: "Kutentha",
      rainfall: "Mvula",
      humidity: "Chinyezi",
      windSpeed: "Mphepo",
    },
    weekly: {
      title: "Kuwona Nyengo ya Sabata",
      subtitle: "Nthawi ya nyengo",
      avgTemp: "Kutentha kwapakati",
      totalRain: "Mvula yonse",
      avgHumidity: "Chinyezi chapakati",
      avgWind: "Liwiro la mphepo lapakati",
      rainyDays: "Masiku a mvula",
    },
    forecast: {
      title: "Nyengo ya Masiku 5 Otsogola",
      selectDay: "Sankhani tsiku kuti muone malangizo a ulimi ndi mayendedwe",
    },
    farming: {
      title: "Malangizo a Ulimi",
      selectCrop: "Sankhani Mbewu Yanu kuti Mulandire Malangizo",
      toggleLabel: "Onetsani malangizo a ulimi",
      hiddenMessage: "Malangizo a ulimi aabisidwa. Tsegulani swichi kuti muwaone.",
      crops: {
        maize: "Chimanga",
        groundnuts: "Mtedza",
        soyabeans: "Soya",
        tobacco: "Fodya",
        sweetpotatoes: "Mbatata",
      },
    },
    travel: {
      title: "Malangizo a Mayendedwe ndi Chitetezo",
      toggleLabel: "Onetsani malangizo a mayendedwe",
      hiddenMessage: "Malangizo a mayendedwe aabisidwa. Tsegulani swichi kuti muwawerenge.",
    },
    days: ["Lamulo", "Lolemba", "Lachiwiri", "Lachitatu", "Lachinayi", "Lachisanu", "Loweruka"],
    months: [
      "Januware",
      "Febuluwale",
      "Malichi",
      "Epulo",
      "Meyi",
      "Juni",
      "Julayi",
      "Ogasiti",
      "Seputembala",
      "Okutobala",
      "Novembala",
      "Disembala",
    ],
  },
}

export function WeatherDashboard() {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<number>(0)
  const [selectedCrop, setSelectedCrop] = useState<CropType>("maize")
  const [language, setLanguage] = useState<Language>("en")
  const [showFarmingAdvice, setShowFarmingAdvice] = useState(true)
  const [showTravelGuidance, setShowTravelGuidance] = useState(true)

  useEffect(() => {
    fetchWeather()
  }, [])

  async function fetchWeather() {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch("/api/weather")

      if (!response.ok) {
        throw new Error("Failed to fetch weather data")
      }

      const data = await response.json()
      setWeather(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  function getWeatherIcon(iconCode: string, size = 24) {
    const code = iconCode.substring(0, 2)
    const iconProps = { size, className: "shrink-0" }

    switch (code) {
      case "01":
        return <Sun {...iconProps} className="text-yellow-500" />
      case "02":
      case "03":
      case "04":
        return <Cloud {...iconProps} className="text-gray-400" />
      case "09":
      case "10":
      case "11":
        return <CloudRain {...iconProps} className="text-blue-500" />
      default:
        return <Cloud {...iconProps} />
    }
  }

  function generateFarmingAdvice(): AdviceItem[] {
    if (!weather) return []

    const t = translations[language]
    const forecast = weather.forecast.slice(0, 5)

    // Calculate averages and patterns across all 5 days
    const avgTemp = forecast.reduce((sum, day) => sum + (day.tempMax + day.tempMin) / 2, 0) / 5
    const totalRainfall = forecast.reduce((sum, day) => sum + day.rainfall, 0)
    const maxWind = Math.max(...forecast.map((day) => day.windSpeed))
    const avgHumidity = forecast.reduce((sum, day) => sum + day.humidity, 0) / 5

    // Identify patterns
    const rainyDays = forecast.filter((day) => day.rainfall > 5).length
    const heavyRainDays = forecast.filter((day) => day.rainfall > 20).length
    const hotDays = forecast.filter((day) => day.tempMax > 32).length
    const windyDays = forecast.filter((day) => day.windSpeed > 20).length

    const advice: AdviceItem[] = []

    // Get current month for seasonal context
    const currentMonth = new Date().getMonth() + 1 // 1-12
    const seasonalContext = getSeasonalContext(currentMonth, selectedCrop, language)

    if (seasonalContext) {
      advice.push({ text: seasonalContext, type: "safe" })
    }

    if (selectedCrop === "maize") {
      if (language === "en") {
        advice.push({
          text: `🌽 Maize Forecast Analysis: ${rainyDays} rainy days with ${totalRainfall.toFixed(0)}mm total rainfall expected over the next 5 days.`,
          type: "safe",
        })

        // Planting season (November-January)
        if (currentMonth >= 11 || currentMonth <= 1) {
          if (totalRainfall > 50) {
            advice.push({
              text: "🌱 Excellent planting conditions! Good rainfall expected. Plant Chitedze 2Q variety (120 days) or Peacock 10 (115 days) now. Space 75cm between rows, 25cm between plants.",
              type: "safe",
            })
          } else if (totalRainfall > 20) {
            advice.push({
              text: "🌱 Good time for planting. Consider MH18 variety which matures in 110 days. Ensure 5-10cm planting depth in Santhe's clay soils.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Low rainfall forecast. If planting, choose drought-tolerant varieties like SC403 or SC727. Consider delaying planting until more rain is expected.",
              type: "caution",
            })
          }
        }

        // Growing season (January-March)
        if (currentMonth >= 1 && currentMonth <= 3) {
          if (rainyDays >= 3) {
            advice.push({
              text: "💚 Good growing conditions. Apply top dressing fertilizer (CAN or Urea) 4-6 weeks after planting during these rains for better uptake.",
              type: "safe",
            })
          }

          if (heavyRainDays >= 2) {
            advice.push({
              text: "⚠️ Heavy rains forecasted. Check for waterlogging in low-lying areas. Improve drainage to prevent root rot and fungal diseases.",
              type: "caution",
            })
          }

          if (hotDays >= 3) {
            advice.push({
              text: "🌡️ Hot temperatures ahead during critical tasseling stage. Monitor for moisture stress. Consider supplementary irrigation if available.",
              type: "caution",
            })
          }
        }

        // Fertilizer timing
        if (heavyRainDays >= 2) {
          advice.push({
            text: "⛔ Delay fertilizer application - heavy rains will wash away nutrients. Wait for lighter rain days to apply basal or top dressing.",
            type: "danger",
          })
        } else if (rainyDays >= 2 && totalRainfall < 40) {
          advice.push({
            text: "✅ Good window for fertilizer application. Light to moderate rains will help nutrient absorption. Apply D-compound (basal) or CAN (top dressing).",
            type: "safe",
          })
        }

        // Pest and disease
        if (avgHumidity > 75 && rainyDays >= 3) {
          advice.push({
            text: "⚠️ High humidity + rain = maize streak virus and leaf blight risk. Scout for aphids and leafhoppers. Consider applying Karate or Thionex if infestation detected.",
            type: "caution",
          })
        }

        if (windyDays >= 2) {
          advice.push({
            text: "💨 Windy days ahead. Avoid chemical spraying - chemicals will drift. Check for stem lodging after winds, especially in taller varieties.",
            type: "caution",
          })
        }

        // Harvest period (April-June)
        if (currentMonth >= 4 && currentMonth <= 6) {
          if (rainyDays <= 1) {
            advice.push({
              text: "🌾 Dry conditions good for harvesting. Ensure maize moisture is below 13.5% before storage to prevent mold and weevils.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Rain during harvest time. Cover harvested maize immediately. Dry on tarpaulins, not bare ground, to prevent aflatoxin contamination.",
              type: "caution",
            })
          }
        }
      } else {
        // Chichewa translations
        advice.push({
          text: `🌽 Chilosolo cha Chimanga: Masiku ${rainyDays} ali ndi mvula, mvula yonse ${totalRainfall.toFixed(0)}mm m'masiku 5 otsogola.`,
          type: "safe",
        })

        if (currentMonth >= 11 || currentMonth <= 1) {
          if (totalRainfall > 50) {
            advice.push({
              text: "🌱 Nthawi yabwino kwambiri yodzala! Mvula yochuluka ikuyembekezeredwa. Dzalani Chitedze 2Q (masiku 120) kapena Peacock 10 (masiku 115) tsopano. Mitunda 75cm, pakati pa mbewu 25cm.",
              type: "safe",
            })
          } else if (totalRainfall > 20) {
            advice.push({
              text: "🌱 Nthawi yabwino yodzala. Ganizirani mbewu ya MH18 imene imafika pa masiku 110. Ikani pansi 5-10cm mu nthaka ya dongo ya ku Santhe.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Mvula pang'ono ikuyembekezeredwa. Ngati mukudzala, sankhani mbewu zopirira chilala monga SC403 kapena SC727. Ganizirani kuchedwetsa kudzala mpaka mvula zambiri zikayembekezeredwa.",
              type: "caution",
            })
          }
        }

        if (currentMonth >= 1 && currentMonth <= 3) {
          if (rainyDays >= 3) {
            advice.push({
              text: "💚 Nthawi yabwino yakukula. Ikani feteleza ya top dressing (CAN kapena Urea) masabata 4-6 chimanga chikadzala pa nthawi ya mvula zimenezi kuti zikatenge bwino.",
              type: "safe",
            })
          }

          if (heavyRainDays >= 2) {
            advice.push({
              text: "⚠️ Mvula zambiri zikuyembekezeredwa. Yangʼanani madzi osagwira m'malo otsika. Konzani njira yotayira madzi kuti mupewe kuvunda kwa mizu ndi matenda a bowa.",
              type: "caution",
            })
          }

          if (hotDays >= 3) {
            advice.push({
              text: "🌡️ Kutentha kwambiri m'masiku otsogola pa nthawi yofunika (tasseling). Yangʼanani kuti chimanga chikhalabe ndi chinyezi. Thilirani ngati muli nacho chothirira.",
              type: "caution",
            })
          }
        }

        if (heavyRainDays >= 2) {
          advice.push({
            text: "⛔ Pitilizani feteleza - mvula zambiri zidzatsuka michere. Dikilirani masiku a mvula pang'ono kuti muike feteleza (basal kapena top dressing).",
            type: "danger",
          })
        } else if (rainyDays >= 2 && totalRainfall < 40) {
          advice.push({
            text: "✅ Nthawi yabwino yoika feteleza. Mvula pang'ono idzathandiza michere kulowa. Ikani D-compound (basal) kapena CAN (top dressing).",
            type: "safe",
          })
        }

        if (avgHumidity > 75 && rainyDays >= 3) {
          advice.push({
            text: "⚠️ Chinyezi chambiri + mvula = chiopsyezo cha maize streak virus ndi leaf blight. Yang'anani tizilombo (aphids, leafhoppers). Ganizirani kupopera mankhwala monga Karate kapena Thionex ngati mwapeza tizilombo.",
            type: "caution",
          })
        }

        if (windyDays >= 2) {
          advice.push({
            text: "💨 Masiku a mphepo ikubwera. Musapopere mankhwala - adzauluka. Yangʼanani chimanga chigwidwa ndi mphepo pambuyo pa mphepo, makamaka mbewu zitali.",
            type: "caution",
          })
        }

        if (currentMonth >= 4 && currentMonth <= 6) {
          if (rainyDays <= 1) {
            advice.push({
              text: "🌾 Chilala chabwino pa nthawi yokolola. Onetsetsani kuti chinyezi cha chimanga chili pansi pa 13.5% musanasunga kuti musapeze bowa ndi tikulukwe.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Mvula pa nthawi yokolola. Phimbani chimanga chokolola nthawi yomweyo. Umitsani pa matala, osati pansi pomwe, kuti mupеwe poizoni ya aflatoxin.",
              type: "caution",
            })
          }
        }
      }
    } else if (selectedCrop === "groundnuts") {
      // Groundnuts advice with Chichewa
      if (language === "en") {
        advice.push({
          text: `🥜 Groundnut Forecast: ${rainyDays} rainy days, ${totalRainfall.toFixed(0)}mm rainfall expected. Average temperature: ${avgTemp.toFixed(1)}°C.`,
          type: "safe",
        })

        if (currentMonth >= 11 || currentMonth <= 1) {
          if (totalRainfall > 40) {
            advice.push({
              text: "🌱 Good planting window. Plant CG7 variety (100-110 days) or Kakoma (120 days) with spacing of 40cm x 10cm. Groundnuts prefer well-drained Santhe soils.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Wait for more rain before planting. Groundnuts need consistent moisture for first 6 weeks after planting.",
              type: "caution",
            })
          }
        }

        if (heavyRainDays >= 2) {
          advice.push({
            text: "⚠️ Excessive rain causes pod rot in groundnuts. Ensure good drainage. Ridge planting recommended in Santhe's clay soils to prevent waterlogging.",
            type: "caution",
          })
        }

        if (avgHumidity > 80 && rainyDays >= 3) {
          advice.push({
            text: "⛔ CRITICAL: High humidity + rain = serious aflatoxin risk! Monitor for leaf spot disease. Poor drying conditions will cause aflatoxin in pods.",
            type: "danger",
          })
        }

        if (windyDays >= 2) {
          advice.push({
            text: "💨 Strong winds forecasted. Delay any pesticide spraying for leaf spot control. Wind will reduce spray effectiveness.",
            type: "caution",
          })
        }

        if (currentMonth >= 3 && currentMonth <= 5) {
          if (rainyDays <= 1 && avgHumidity < 70) {
            advice.push({
              text: "🌾 Excellent harvest conditions! Dry weather perfect for lifting and drying groundnuts. Harvest when lower leaves turn yellow. Dry to 10% moisture before storage.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Rain during harvest - HIGH aflatoxin risk! Dry immediately on raised racks, never on ground. Shell and inspect for mold. Reject moldy nuts.",
              type: "danger",
            })
          }
        }
      } else {
        advice.push({
          text: `🥜 Chilosolo cha Mtedza: Masiku ${rainyDays} a mvula, mvula ${totalRainfall.toFixed(0)}mm ikuyembekezeredwa. Kutentha: ${avgTemp.toFixed(1)}°C.`,
          type: "safe",
        })

        if (currentMonth >= 11 || currentMonth <= 1) {
          if (totalRainfall > 40) {
            advice.push({
              text: "🌱 Nthawi yabwino yodzala. Dzalani mbewu ya CG7 (masiku 100-110) kapena Kakoma (masiku 120). Mitunda 40cm x 10cm. Mtedza umakonda nthaka yotaya madzi bwino monga ya ku Santhe.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Dikilirani mvula zambiri musanadzale. Mtedza umafuna chinyezi chokwanira m'masabata 6 oyamba.",
              type: "caution",
            })
          }
        }

        if (heavyRainDays >= 2) {
          advice.push({
            text: "⚠️ Mvula zambiri zimayambitsa kuvunda kwa nsawawa. Onetsetsani kuti madzi amatuluka bwino. Dzalani pa mapiri ku nthaka ya dongo ya Santhe kuti madzi asagwire.",
            type: "caution",
          })
        }

        if (avgHumidity > 80 && rainyDays >= 3) {
          advice.push({
            text: "⛔ CHENJEZO: Chinyezi chambiri + mvula = chiopsyezo chachikulu cha aflatoxin poizoni! Yangʼanani matenda a masamba (leaf spot). Kusawumitsa bwino kumabweretsa aflatoxin mu nsawawa.",
            type: "danger",
          })
        }

        if (windyDays >= 2) {
          advice.push({
            text: "💨 Mphepo yamphamvu ikuyembekezeredwa. Pitilizani kupopera mankhwala. Mphepo idzachepetsa mphamvu ya mankhwala.",
            type: "caution",
          })
        }

        if (currentMonth >= 3 && currentMonth <= 5) {
          if (rainyDays <= 1 && avgHumidity < 70) {
            advice.push({
              text: "🌾 Nthawi yabwino kwambiri yokolola! Chilala chabwino kuukira ndi kuwumitsa mtedza. Kololan pamene masamba akumunsi asanduka achikasu. Umitsani mpaka 10% chinyezi musanasunga.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Mvula pa nthawi yokolola - CHIOPSYEZO CHA AFLATOXIN! Umitsani nthawi yomweyo pa zinthu zokwezedwa, osati pansi. Swani ndi kuyang'ana bowa. Tayani mtedza wa bowa.",
              type: "danger",
            })
          }
        }
      }
    } else if (selectedCrop === "soyabeans") {
      // Soya beans advice
      if (language === "en") {
        advice.push({
          text: `🫘 Soya Bean Forecast: ${rainyDays} rainy days with ${totalRainfall.toFixed(0)}mm total rainfall. Temperature averaging ${avgTemp.toFixed(1)}°C.`,
          type: "safe",
        })

        if (currentMonth >= 11 || currentMonth <= 1) {
          if (totalRainfall > 50) {
            advice.push({
              text: "🌱 Excellent for soya planting! Plant Tikolore or Makwacha varieties (90-120 days). Space 50cm between rows, 5cm between plants. Inoculate seed with rhizobium for nitrogen fixation.",
              type: "safe",
            })
          } else if (totalRainfall > 25) {
            advice.push({
              text: "🌱 Adequate moisture for soya planting. Use SC Serenade variety (early maturing, 80-90 days). Plant 3-5cm deep in Santhe soils.",
              type: "safe",
            })
          }
        }

        if (avgHumidity > 80 && rainyDays >= 3) {
          advice.push({
            text: "⚠️ High humidity with rain promotes fungal diseases (rust, powdery mildew). Monitor leaves closely. Good air circulation is key - avoid overcrowding.",
            type: "caution",
          })
        }

        if (currentMonth >= 2 && currentMonth <= 4) {
          if (hotDays >= 3) {
            advice.push({
              text: "🌡️ High temperatures during flowering/pod filling can reduce yields. Ensure adequate soil moisture. Mulching helps retain moisture in Santhe conditions.",
              type: "caution",
            })
          }
        }

        if (windyDays >= 2) {
          advice.push({
            text: "💨 Windy conditions ahead. Postpone herbicide or pesticide application. Wind reduces effectiveness and causes drift to neighboring crops.",
            type: "caution",
          })
        }

        if (currentMonth >= 4 && currentMonth <= 6) {
          if (rainyDays <= 1) {
            advice.push({
              text: "🌾 Good harvest window. Harvest when 95% of pods are brown and rattle when shaken. Dry to 12-13% moisture. Store in airtight containers to maintain quality.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Rainy conditions during harvest. Pods may split and sprout. Harvest quickly during dry spells and dry immediately on raised platforms.",
              type: "caution",
            })
          }
        }
      } else {
        advice.push({
          text: `🫘 Chilosolo cha Soya: Masiku ${rainyDays} a mvula, mvula ${totalRainfall.toFixed(0)}mm yonse. Kutentha pafupifupi ${avgTemp.toFixed(1)}°C.`,
          type: "safe",
        })

        if (currentMonth >= 11 || currentMonth <= 1) {
          if (totalRainfall > 50) {
            advice.push({
              text: "🌱 Kwabwino kwambiri kudzala soya! Dzalani Tikolore kapena Makwacha (masiku 90-120). Mitunda 50cm, pakati pa mbewu 5cm. Ikani rhizobium pa mbewu kuti ipange nitrogen.",
              type: "safe",
            })
          } else if (totalRainfall > 25) {
            advice.push({
              text: "🌱 Chinyezi chokwanira kudzala soya. Gwiritsani ntchito SC Serenade (yofulumira, masiku 80-90). Ikani pansi 3-5cm mu nthaka ya Santhe.",
              type: "safe",
            })
          }
        }

        if (avgHumidity > 80 && rainyDays >= 3) {
          advice.push({
            text: "⚠️ Chinyezi chambiri ndi mvula zimabweretsa matenda a bowa (rust, powdery mildew). Yangʼanani masamba mosadekha. Mpweya woyenda bwino ndi wofunika - musadzale modekha.",
            type: "caution",
          })
        }

        if (currentMonth >= 2 && currentMonth <= 4) {
          if (hotDays >= 3) {
            advice.push({
              text: "🌡️ Kutentha kwambiri pa nthawi ya maluwa/kukhwima nsawawa kungachepetse zokolola. Onetsetsani chinyezi chokwanira m'nthaka. Phimba nthaka kuti chikhale ndi chinyezi ku Santhe.",
              type: "caution",
            })
          }
        }

        if (windyDays >= 2) {
          advice.push({
            text: "💨 Mphepo yamphamvu ikubwera. Pitilizani kupopera mankhwala. Mphepo imachepetsa mphamvu ya mankhwala ndipo imawulukitsa ku mbewu zina.",
            type: "caution",
          })
        }

        if (currentMonth >= 4 && currentMonth <= 6) {
          if (rainyDays <= 1) {
            advice.push({
              text: "🌾 Nthawi yabwino yokolola. Kololan pamene nsawawa 95% zakhala zofiirira ndipo zimakokoma mukazazigwedeza. Umitsani ku 12-13% chinyezi. Sungani m'zotsekedwa kuti zikhale zabwino.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Mvula pa nthawi yokolola. Nsawawa zingaphuluke ndi kumera. Kololan mwachangu m'nthawi ya chilala ndipo umitsani nthawi yomweyo pa zinthu zokwezedwa.",
              type: "caution",
            })
          }
        }
      }
    } else if (selectedCrop === "tobacco") {
      // Tobacco advice
      if (language === "en") {
        advice.push({
          text: `🌿 Tobacco Forecast: ${rainyDays} rainy days, ${totalRainfall.toFixed(0)}mm rainfall. Avg temperature: ${avgTemp.toFixed(1)}°C, max wind: ${maxWind.toFixed(0)}km/h.`,
          type: "safe",
        })

        if (currentMonth >= 9 && currentMonth <= 11) {
          advice.push({
            text: "🌱 Nursery bed preparation time! Prepare raised beds (1m x 10m), sterilize soil, and sow tobacco seeds. Cover with grass until germination (7-10 days).",
            type: "safe",
          })

          if (rainyDays >= 3) {
            advice.push({
              text: "⚠️ Protect nursery beds from heavy rain. Too much water washes away seeds and causes damping-off disease. Use transparent plastic covers during rains.",
              type: "caution",
            })
          }
        }

        if (currentMonth >= 11 || currentMonth === 12) {
          if (totalRainfall > 50) {
            advice.push({
              text: "🌱 Good transplanting conditions! Transplant seedlings (6-8 weeks old) to main field. Space 1.2m x 50cm. Choose burley varieties suitable for Kasungu conditions.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Wait for better rains before transplanting. Seedlings need consistent moisture for 2-3 weeks after transplanting to establish properly.",
              type: "caution",
            })
          }
        }

        if (avgHumidity > 85 && rainyDays >= 4) {
          advice.push({
            text: "⛔ CRITICAL RISK: Blue mold disease alert! Very high humidity + continuous rain creates perfect conditions for blue mold. Scout fields daily. Remove infected plants immediately and burn them away from the field.",
            type: "danger",
          })
        } else if (avgHumidity > 75 && rainyDays >= 3) {
          advice.push({
            text: "⚠️ Increased disease pressure. Watch for signs of blue mold (blue-grey powder on leaves). Apply Ridomil or Dithane preventatively if conditions persist.",
            type: "caution",
          })
        }

        if (windyDays >= 3) {
          advice.push({
            text: "💨 Strong winds can damage tobacco leaves and spread blue mold spores. Avoid chemical spraying. Check for mechanical damage after windy periods.",
            type: "caution",
          })
        }

        if (currentMonth >= 1 && currentMonth <= 3) {
          if (rainyDays >= 2 && totalRainfall < 40) {
            advice.push({
              text: "✅ Good period for fertilizer application. Apply CAN (200kg/ha) as top dressing 4-6 weeks after transplanting. Light rains will aid nutrient uptake.",
              type: "safe",
            })
          } else if (heavyRainDays >= 2) {
            advice.push({
              text: "⛔ Heavy rains forecasted. Delay top dressing fertilizer - nutrients will leach away. Wait for lighter rain conditions.",
              type: "danger",
            })
          }
        }

        if (currentMonth >= 3 && currentMonth <= 5) {
          if (rainyDays <= 1 && avgHumidity < 65) {
            advice.push({
              text: "🌾 Good reaping conditions starting. Begin harvesting from bottom leaves when they turn yellow-green. Dry weather excellent for barn curing. Aim for golden color.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ High humidity during curing period. Maintain proper ventilation in barn. Poor curing conditions lead to mold and low leaf quality/prices.",
              type: "caution",
            })
          }
        }
      } else {
        advice.push({
          text: `🌿 Chilosolo cha Fodya: Masiku ${rainyDays} a mvula, mvula ${totalRainfall.toFixed(0)}mm. Kutentha: ${avgTemp.toFixed(1)}°C, mphepo: ${maxWind.toFixed(0)}km/h.`,
          type: "safe",
        })

        if (currentMonth >= 9 && currentMonth <= 11) {
          advice.push({
            text: "🌱 Nthawi yokonza mbewu (nursery)! Konzani malo okwezedwa (1m x 10m), phani nthaka, ndipo mudzale mbewu za fodya. Phimbani ndi udzu mpaka mbewu zimera (masiku 7-10).",
            type: "safe",
          })

          if (rainyDays >= 3) {
            advice.push({
              text: "⚠️ Tetezani malo a mbewu ku mvula zambiri. Madzi ambiri amasukutu mbewu ndi kubweretsa matenda. Gwiritsani ntchito zophimba za pulasitiki zowonekera pa nthawi ya mvula.",
              type: "caution",
            })
          }
        }

        if (currentMonth >= 11 || currentMonth === 12) {
          if (totalRainfall > 50) {
            advice.push({
              text: "🌱 Nthawi yabwino yokusamutsa mbewu! Samutsani mbewu (masabata 6-8) kumunda. Mitunda 1.2m x 50cm. Sankhani mbewu za burley zoyenera ku Kasungu.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Dikilirani mvula zambiri musanusamutse mbewu. Mbewu zimafuna chinyezi chokhulupirika masabata 2-3 pambuyo pakulima kuti zikhazikike bwino.",
              type: "caution",
            })
          }
        }

        if (avgHumidity > 85 && rainyDays >= 4) {
          advice.push({
            text: "⛔ CHENJEZO CHACHIKULU: Chiopsyezo cha blue mold (matenda)! Chinyezi chambiri + mvula yosalekeza zimapanga mikhalidwe yabwino ya blue mold. Yang'anani kuminda tsiku ndi tsiku. Chotsani zomera zodwala nthawi yomweyo ndipo muzitenthere kutali ndi munda.",
            type: "danger",
          })
        } else if (avgHumidity > 75 && rainyDays >= 3) {
          advice.push({
            text: "⚠️ Chiopsyezo cha matenda chikukula. Yangʼanani zizindikiro za blue mold (fumbi la buluu-grey pa masamba). Poperani Ridomil kapena Dithane kuti muteteze ngati mikhalidweyi ikupitirira.",
            type: "caution",
          })
        }

        if (windyDays >= 3) {
          advice.push({
            text: "💨 Mphepo yamphamvu ingawononge masamba a fodya ndi kufalitsa tizilombo ta blue mold. Musapopere mankhwala. Yangʼanani kuwonongeka kwa mphepo pambuyo pa masiku a mphepo.",
            type: "caution",
          })
        }

        if (currentMonth >= 1 && currentMonth <= 3) {
          if (rainyDays >= 2 && totalRainfall < 40) {
            advice.push({
              text: "✅ Nthawi yabwino yoika feteleza. Ikani CAN (200kg/ha) ngati top dressing masabata 4-6 pambuyo pakulima. Mvula pang'ono idzathandiza michere kulowa.",
              type: "safe",
            })
          } else if (heavyRainDays >= 2) {
            advice.push({
              text: "⛔ Mvula zambiri zikuyembekezeredwa. Pitilizani feteleza ya top dressing - michere idzatsukidwa. Dikilirani mvula pang'ono.",
              type: "danger",
            })
          }
        }

        if (currentMonth >= 3 && currentMonth <= 5) {
          if (rainyDays <= 1 && avgHumidity < 65) {
            advice.push({
              text: "🌾 Nthawi yabwino yoyamba kukolola. Yambani kukolola masamba akumunsi pamene asanduka achikasu-obiriwira. Chilala chabwino kupanga (curing) m'nyumba. Yesani kuti masamba akhale golide.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Chinyezi chambiri pa nthawi ya curing. Onetsetsani mpweya woyenda bwino m'nyumba. Kusapanga bwino kumabweretsa bowa ndi masamba oipa/mitengo yotsika.",
              type: "caution",
            })
          }
        }
      }
    } else if (selectedCrop === "sweetpotatoes") {
      // Sweet potatoes advice
      if (language === "en") {
        advice.push({
          text: `🍠 Sweet Potato Forecast: ${rainyDays} rainy days expected with ${totalRainfall.toFixed(0)}mm rainfall. Temperature: ${avgTemp.toFixed(1)}°C.`,
          type: "safe",
        })

        if (currentMonth >= 10 && currentMonth <= 1) {
          if (totalRainfall > 40) {
            advice.push({
              text: "🌱 Ideal planting time! Plant Zondeni, Kakamega, or Kenya varieties (90-120 days). Use vine cuttings 25-30cm long. Space 30cm between plants in ridges 1m apart. Santhe's soils need good ridging.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Wait for better rainfall before planting sweet potatoes. Vines need consistent moisture for first 2-3 weeks to establish roots.",
              type: "caution",
            })
          }
        }

        if (heavyRainDays >= 2) {
          advice.push({
            text: "⚠️ Heavy rain can cause waterlogging and root rot. Ensure ridges are high enough (30cm). Make drainage channels between ridges in Santhe's clay soils.",
            type: "caution",
          })
        }

        if (currentMonth >= 12 && currentMonth <= 3) {
          if (rainyDays >= 2 && totalRainfall < 50) {
            advice.push({
              text: "💚 Good growing conditions. Weed regularly - sweet potatoes don't compete well with weeds. Top up ridges as roots expand. No fertilizer needed for sweet potatoes.",
              type: "safe",
            })
          }

          if (hotDays >= 3) {
            advice.push({
              text: "🌡️ High temperatures promote good tuber formation. However, ensure adequate soil moisture. Mulching helps retain moisture and suppresses weeds.",
              type: "safe",
            })
          }
        }

        if (avgHumidity > 80 && rainyDays >= 4) {
          advice.push({
            text: "⚠️ High humidity + continuous rain increases risk of fungal diseases on leaves (leaf spot). Monitor vines. Good air circulation important - don't let vines mat together.",
            type: "caution",
          })
        }

        if (windyDays >= 3) {
          advice.push({
            text: "💨 Strong winds can damage sweet potato vines. Not a major concern as vines grow low. Check for uprooted vines after storms.",
            type: "safe",
          })
        }

        if (currentMonth >= 3 && currentMonth <= 6) {
          if (rainyDays <= 2) {
            advice.push({
              text: "🌾 Harvest time approaching! Early varieties (90 days) ready now, late varieties (120 days) need more time. Harvest when leaves start yellowing. Dry weather ideal for harvesting and curing for 1 week before eating/selling.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Rainy conditions during harvest. Harvest carefully to avoid bruising tubers. Cure in well-ventilated area. Wet conditions promote rotting in storage.",
              type: "caution",
            })
          }
        }
      } else {
        advice.push({
          text: `🍠 Chilosolo cha Mbatata: Masiku ${rainyDays} a mvula akuyembekezeredwa ndi mvula ${totalRainfall.toFixed(0)}mm. Kutentha: ${avgTemp.toFixed(1)}°C.`,
          type: "safe",
        })

        if (currentMonth >= 10 && currentMonth <= 1) {
          if (totalRainfall > 40) {
            advice.push({
              text: "🌱 Nthawi yabwino yodzala! Dzalani mbewu za Zondeni, Kakamega, kapena Kenya (masiku 90-120). Gwiritsani ntchito tsinde 25-30cm. Mitunda 30cm pakati pa mbewu pa mapiri 1m. Nthaka ya Santhe imafuna kuumba mapiri abwino.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Dikilirani mvula zambiri musanadzale mbatata. Tsinde limafuna chinyezi chokhulupirika masabata 2-3 kuti likhazikike mizu.",
              type: "caution",
            })
          }
        }

        if (heavyRainDays >= 2) {
          advice.push({
            text: "⚠️ Mvula zambiri zingabweretse madzi osagwira ndi kuvunda kwa mizu. Onetsetsani mapiri ndi okweza bwino (30cm). Pangani njira zotayira madzi pakati pa mapiri mu nthaka ya dongo ya Santhe.",
            type: "caution",
          })
        }

        if (currentMonth >= 12 && currentMonth <= 3) {
          if (rainyDays >= 2 && totalRainfall < 50) {
            advice.push({
              text: "💚 Nthawi yabwino yakukula. Palani udzu mopitirira - mbatata sizitha kumenyana ndi udzu. Onjezerani nthaka pa mapiri pamene mizu ikukula. Palibe feteleza yofunikira kwa mbatata.",
              type: "safe",
            })
          }

          if (hotDays >= 3) {
            advice.push({
              text: "🌡️ Kutentha kwambiri kumathandiza mbatata kukula bwino. Komabe, onetsetsani chinyezi chokwanira m'nthaka. Kuphimba nthaka kumathandiza kusunga chinyezi ndi kuchepetsa udzu.",
              type: "safe",
            })
          }
        }

        if (avgHumidity > 80 && rainyDays >= 4) {
          advice.push({
            text: "⚠️ Chinyezi chambiri + mvula yosalekeza zimawonjezera chiopsyezo cha matenda a bowa pa masamba (leaf spot). Yang'anani tsinde. Mpweya woyenda bwino ndiwofunikira - musasiye tsinde ligwirizane pamodzi.",
            type: "caution",
          })
        }

        if (windyDays >= 3) {
          advice.push({
            text: "💨 Mphepo yamphamvu ingawononge tsinde la mbatata. Si vuto lalikulu chifukwa tsinde limamera pafupi ndi pansi. Yangʼanani tsinde lozulidwa ndi namondwe pambuyo pa mphepo.",
            type: "safe",
          })
        }

        if (currentMonth >= 3 && currentMonth <= 6) {
          if (rainyDays <= 2) {
            advice.push({
              text: "🌾 Nthawi yokolola ikuyandikira! Mbewu zofulumira (masiku 90) zili zokonzeka tsopano, mbewu zochedwa (masiku 120) zikufuna nthawi yambiri. Kololan pamene masamba ayamba kusanduka achikasu. Chilala chabwino kukolola ndi kuuritsa kwa sabata 1 musanadye/kugulitsa.",
              type: "safe",
            })
          } else {
            advice.push({
              text: "⚠️ Mvula pa nthawi yokolola. Kololan mosamala kuti musavulaze mbatata. Umitsani m'malo okhala ndi mpweya. Mvula imapangitsa kuvunda m'nthawi ya kusungitsa.",
              type: "caution",
            })
          }
        }
      }
    }

    if (advice.length === 0) {
      if (language === "en") {
        advice.push({
          text: "Monitor weather conditions and adjust farming activities accordingly.",
          type: "safe",
        })
      } else {
        advice.push({
          text: "Yang'anani nyengo ndipo sinthani ntchito za ulimi molingana ndi nyengozi.",
          type: "safe",
        })
      }
    }

    return advice
  }

  function generateTravelGuidance(): AdviceItem[] {
    if (!weather) return []

    const t = translations[language]
    const guidance: AdviceItem[] = []
    const day = weather.forecast[selectedDay]

    if (language === "en") {
      if (day.rainfall > 50) {
        guidance.push({
          text: "⛔ DANGEROUS: Heavy rainfall forecasted (>50mm). Flooding risk high on rural roads. Avoid unnecessary travel. Bridges and low-lying areas may be impassable.",
          type: "danger",
        })
      } else if (day.rainfall > 20) {
        guidance.push({
          text: "⚠️ CAUTION: Moderate to heavy rain expected. Roads may be slippery and muddy, especially unpaved routes to Santhe. Allow extra travel time. Use appropriate transport.",
          type: "caution",
        })
      } else if (day.rainfall > 5) {
        guidance.push({
          text: "✅ Light rain possible. Roads should be passable but exercise caution on unpaved sections. Carry rain protection if traveling on foot or bicycle.",
          type: "safe",
        })
      } else {
        guidance.push({
          text: "✅ SAFE: Dry conditions expected. Good day for travel to markets or town. Roads to Kasungu Boma should be clear.",
          type: "safe",
        })
      }

      if (day.windSpeed > 30) {
        guidance.push({
          text: "⚠️ Strong winds forecasted. Secure loose items on vehicles. Cyclists and motorcyclists should be cautious of crosswinds.",
          type: "caution",
        })
      }

      if (day.tempMax > 35) {
        guidance.push({
          text: "🌡️ Very hot day ahead. If traveling, carry water and take breaks in shade. Avoid walking long distances during midday (11am-3pm).",
          type: "caution",
        })
      }

      if (day.tempMax < 20 && selectedDay === 0) {
        guidance.push({
          text: "🌤️ Cool and pleasant conditions for travel. Good day for market trips or field visits.",
          type: "safe",
        })
      }
    } else {
      // Chichewa translations for travel guidance
      if (day.rainfall > 50) {
        guidance.push({
          text: "⛔ KOPSA: Mvula yambiri ikuyembekezeredwa (>50mm). Chiopsyezo cha madzi chachikulu pa misewu yakumidzi. Pewani maulendo osafunikira. Mabridgi ndi malo otsika angakhale osadutsa.",
          type: "danger",
        })
      } else if (day.rainfall > 20) {
        guidance.push({
          text: "⚠️ CHENJEZO: Mvula yambiri ikuyembekezeredwa. Misewu ingakhale yotelera ndi matope, makamaka njira zosapakidwa za ku Santhe. Patsani nthawi yowonjezera pa ulendo. Gwiritsani ntchito mayendedwe oyenera.",
          type: "caution",
        })
      } else if (day.rainfall > 5) {
        guidance.push({
          text: "✅ Mvula pang'ono ingagwe. Misewu iyenera kudutsidwa koma samalani pa magawo osapakidwa. Nyamulani zotetezera mvula ngati mwayenda ndi mapazi kapena njinga.",
          type: "safe",
        })
      } else {
        guidance.push({
          text: "✅ WABWINO: Chilala chikuyembekezeredwa. Tsiku labwino la maulendo ku misika kapena m'tauni. Misewu ya ku Kasungu Boma iyenera kukhala yabwino.",
          type: "safe",
        })
      }

      if (day.windSpeed > 30) {
        guidance.push({
          text: "⚠️ Mphepo yamphamvu ikuyembekezeredwa. Mangani zinthu zosagwira pa galimoto. Okwera njinga ndi mpanganja ayenera kusamala za mphepo zodutsa.",
          type: "caution",
        })
      }

      if (day.tempMax > 35) {
        guidance.push({
          text: "🌡️ Tsiku lotentha kwambiri likubwera. Ngati mukuyenda, nyamulani madzi ndipo pumulani m'mthunzi. Pewani kuyenda mitunda yaitali masana (11am-3pm).",
          type: "caution",
        })
      }

      if (day.tempMax < 20 && selectedDay === 0) {
        guidance.push({
          text: "🌤️ Nyengo yozizira ndi yabwino pa ulendo. Tsiku labwino la maulendo amisika kapena kuyendera m'minda.",
          type: "safe",
        })
      }
    }

    return guidance
  }

  function getAlertColor(type: "safe" | "caution" | "danger") {
    switch (type) {
      case "safe":
        return "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200"
      case "caution":
        return "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
      case "danger":
        return "border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-900/40 dark:text-red-200"
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-100 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-slate-600 dark:text-slate-300 mx-auto" />
          <p className="text-lg font-medium text-muted-foreground">
            {language === "en" ? "Loading weather data..." : "Kutsitsa chidziwitso cha nyengo..."}
          </p>
        </div>
      </div>
    )
  }

  if (error || !weather) {
    return (
      <div className="min-h-screen bg-neutral-100 dark:bg-slate-950 flex items-center justify-center p-4">
        <Alert className="max-w-md border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/40">
          <AlertTriangle className="h-5 w-5 text-red-700 dark:text-red-300" />
          <AlertDescription className="text-red-900 dark:text-red-100">
            {error || (language === "en" ? "Failed to load weather data" : "Kulephera kutsitsa chidziwitso cha nyengo")}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const farmingAdvice = generateFarmingAdvice()
  const travelGuidance = generateTravelGuidance()
  const selectedDayData = weather.forecast[selectedDay]
  const t = translations[language]
  const weeklyInsights = getWeeklyInsights(weather.forecast)
  const lastUpdatedDate = new Date(weather.timestamp)
  const formattedLastUpdatedDate =
    language === "en"
      ? lastUpdatedDate.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : formatDateChichewa(lastUpdatedDate)
  const formattedLastUpdatedTime = lastUpdatedDate.toLocaleTimeString(language === "en" ? "en-US" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  })
  const timezoneLabel = "Africa/Blantyre"

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-slate-950 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header with Language Selector */}
        <div className="py-6">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white/80 shadow-xl backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/80">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.22),_transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,_rgba(14,165,233,0.18),_transparent_55%)]" />
            <div className="relative grid gap-8 p-8 md:p-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.9fr)]">
              <div className="flex flex-col gap-5 text-center lg:text-left">
                <div className="inline-flex items-center justify-center lg:justify-start gap-2 px-4 py-2 bg-white/80 dark:bg-slate-900/60 border border-white/70 dark:border-slate-800/70 rounded-full text-xs font-semibold uppercase tracking-[0.28em] text-slate-600 dark:text-slate-300">
                  <Calendar size={14} />
                  {t.header.dashboard}
                </div>
                <div className="space-y-3">
                  <h1 className="text-4xl md:text-5xl font-bold text-balance text-slate-900 dark:text-slate-100">
                    {t.header.location}
                  </h1>
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <MapPin size={16} className="text-slate-500 dark:text-slate-400" />
                      Kasungu District · Malawi
                    </span>
                    <span className="hidden sm:inline text-slate-400 dark:text-slate-600">•</span>
                    <span className="text-muted-foreground">
                      Daily agronomic outlook for local growers
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {formattedLastUpdatedDate}
                  </span>
                  <span className="hidden sm:inline text-slate-400 dark:text-slate-600">•</span>
                  <span>
                    {formattedLastUpdatedTime} {t.header.at} {timezoneLabel}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-6 bg-white/85 dark:bg-slate-950/60 border border-white/70 dark:border-slate-800/60 rounded-2xl p-6 shadow-lg">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500 dark:text-slate-400">
                      Language
                    </span>
                    <div className="inline-flex items-center gap-2 bg-white dark:bg-slate-900 rounded-full p-1 border border-slate-200 dark:border-slate-800">
                      <button
                        onClick={() => setLanguage("en")}
                        className={cn(
                          "px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-1.5",
                          language === "en"
                            ? "bg-slate-900 text-white shadow-sm"
                            : "text-muted-foreground hover:text-slate-900 dark:hover:text-slate-100",
                        )}
                      >
                        <Languages size={14} />
                        English
                      </button>
                      <button
                        onClick={() => setLanguage("ny")}
                        className={cn(
                          "px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-1.5",
                          language === "ny"
                            ? "bg-slate-900 text-white shadow-sm"
                            : "text-muted-foreground hover:text-slate-900 dark:hover:text-slate-100",
                        )}
                      >
                        <Languages size={14} />
                        Chichewa
                      </button>
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Toggle between English and Chichewa so stakeholders receive guidance in the most comfortable language.
                  </p>
                </div>

                <div className="space-y-4 border-t border-slate-200/70 dark:border-slate-800/60 pt-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500 dark:text-slate-400">
                    Daily email brief
                  </span>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                    <div className="sm:order-2">
                      <SubscriptionDialog />
                    </div>
                    <p className="text-sm text-muted-foreground leading-6 sm:flex-1 sm:order-1">
                      Receive a concise field-readiness summary at 6 AM {timezoneLabel} with rainfall outlook, agronomic tips, and travel alerts.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Current Weather */}
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg">
          <CardContent className="p-8 md:p-10">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="flex flex-col items-center lg:items-start gap-6">
                <div className="flex items-center gap-6">
                  {getWeatherIcon(weather.current.icon, 96)}
                  <div>
                    <div className="text-7xl md:text-8xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      {Math.round(weather.current.temp)}°
                    </div>
                    <p className="text-xl md:text-2xl font-medium text-slate-600 dark:text-slate-300 capitalize mt-2">
                      {weather.current.description}
                    </p>
                  </div>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">{t.current.title}</h2>
              </div>

              <div className="grid grid-cols-2 gap-6 w-full lg:w-auto">
                {[
                  {
                    icon: <CloudRain size={28} className="text-slate-500 dark:text-slate-300" />,
                    label: t.current.rainfall,
                    value: `${weather.current.rainfall.toFixed(1)} mm`,
                  },
                  {
                    icon: <Droplets size={28} className="text-slate-500 dark:text-slate-300" />,
                    label: t.current.humidity,
                    value: `${weather.current.humidity}%`,
                  },
                  {
                    icon: <Wind size={28} className="text-slate-500 dark:text-slate-300" />,
                    label: t.current.windSpeed,
                    value: `${weather.current.windSpeed} km/h`,
                  },
                  {
                    icon: <Thermometer size={28} className="text-slate-500 dark:text-slate-300" />,
                    label: t.current.temperature,
                    value: `${Math.round(weather.current.temp)}°C`,
                  },
                ].map((item, index) => (
                  <div
                    key={index}
                    className="bg-slate-100/80 dark:bg-slate-800/60 rounded-xl p-5 min-w-[140px] text-left"
                  >
                    <div className="flex items-center gap-3 mb-2 text-slate-600 dark:text-slate-300">{item.icon}</div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">{item.label}</p>
                    <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {weeklyInsights && (
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                {t.weekly.title}
              </CardTitle>
              <p className="text-muted-foreground text-sm mt-2">
                {t.weekly.subtitle}: {formatWeekRange(language, weeklyInsights.startDate, weeklyInsights.endDate)}
              </p>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-sm text-muted-foreground">{t.weekly.avgTemp}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {weeklyInsights.avgTemp.toFixed(1)}°C
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-sm text-muted-foreground">{t.weekly.totalRain}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {weeklyInsights.totalRainfall.toFixed(0)} mm
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-sm text-muted-foreground">{t.weekly.avgHumidity}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {weeklyInsights.avgHumidity.toFixed(0)}%
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-sm text-muted-foreground">{t.weekly.avgWind}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {weeklyInsights.avgWindSpeed.toFixed(1)} km/h
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-sm text-muted-foreground">{t.weekly.rainyDays}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {weeklyInsights.rainyDays}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 5-Day Forecast */}
        <Card className="shadow-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="pb-4">
            <CardTitle className="text-3xl font-bold text-center text-slate-900 dark:text-slate-100">
              {t.forecast.title}
            </CardTitle>
            <p className="text-center text-muted-foreground mt-2 font-medium">{t.forecast.selectDay}</p>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {weather.forecast.map((day, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedDay(index)}
                  className={cn(
                    "p-5 rounded-xl border transition-all duration-300 hover:shadow-sm text-center space-y-3",
                    selectedDay === index
                      ? "bg-slate-900 text-white border-slate-900 shadow-md scale-[1.02]"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500",
                  )}
                >
                  <p className="font-bold text-lg">
                    {language === "en"
                      ? new Date(day.date).toLocaleDateString("en-US", { weekday: "short" })
                      : getDayNameChichewa(new Date(day.date))}
                  </p>
                  <p className="text-sm opacity-90">
                    {language === "en"
                      ? new Date(day.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                      : formatDateShortChichewa(new Date(day.date))}
                  </p>
                  <div className="flex justify-center py-2">{getWeatherIcon(day.icon, 48)}</div>
                  <div className="space-y-1">
                    <p className="text-2xl font-bold">
                      {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
                    </p>
                    <p className="text-sm opacity-90">
                      <CloudRain className="inline mr-1 text-slate-500" size={14} />
                      {day.rainfall.toFixed(0)}mm
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Farming Advice */}
        <Card className="shadow-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="pb-4 space-y-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <CardTitle className="text-3xl font-bold flex items-center gap-3 text-slate-900 dark:text-slate-100">
                <span className="text-3xl">🌾</span>
                <span>{t.farming.title}</span>
              </CardTitle>
              <div className="flex items-center gap-3">
                <Label htmlFor="toggle-farming" className="text-sm text-muted-foreground">
                  {t.farming.toggleLabel}
                </Label>
                <Switch
                  id="toggle-farming"
                  checked={showFarmingAdvice}
                  onCheckedChange={setShowFarmingAdvice}
                  aria-label={t.farming.toggleLabel}
                />
              </div>
            </div>
            <p className="text-muted-foreground font-medium">
              {language === "en"
                ? new Date(selectedDayData.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })
                : formatDateChichewa(new Date(selectedDayData.date))}
            </p>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {showFarmingAdvice ? (
              <>
                <div className="mb-6">
                  <label className="text-sm font-semibold text-muted-foreground mb-3 block">{t.farming.selectCrop}:</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                      { value: "maize", label: t.farming.crops.maize, icon: "🌽" },
                      { value: "groundnuts", label: t.farming.crops.groundnuts, icon: "🥜" },
                      { value: "soyabeans", label: t.farming.crops.soyabeans, icon: "🫘" },
                      { value: "tobacco", label: t.farming.crops.tobacco, icon: "🌿" },
                      { value: "sweetpotatoes", label: t.farming.crops.sweetpotatoes, icon: "🍠" },
                    ].map((crop) => (
                      <button
                        key={crop.value}
                        onClick={() => setSelectedCrop(crop.value as CropType)}
                        className={cn(
                          "px-4 py-3 rounded-lg font-medium text-sm transition-all duration-200 border flex items-center gap-2 justify-center",
                          selectedCrop === crop.value
                            ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-500 dark:hover:border-slate-500",
                        )}
                      >
                        <span>{crop.icon}</span>
                        <span>{crop.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {farmingAdvice.map((item, index) => (
                    <Alert
                      key={index}
                      className={cn("border-l-4 transition-all duration-200 bg-white dark:bg-slate-900", getAlertColor(item.type))}
                    >
                      <AlertDescription className="text-sm leading-relaxed font-medium text-slate-700 dark:text-slate-200">
                        {item.text}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground italic">{t.farming.hiddenMessage}</p>
            )}
          </CardContent>
        </Card>

        {/* Travel Guidance */}
        <Card className="shadow-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="pb-4 space-y-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <CardTitle className="text-3xl font-bold flex items-center gap-3 text-slate-900 dark:text-slate-100">
                <Navigation className="text-slate-500 dark:text-slate-300" size={28} />
                <span>{t.travel.title}</span>
              </CardTitle>
              <div className="flex items-center gap-3">
                <Label htmlFor="toggle-travel" className="text-sm text-muted-foreground">
                  {t.travel.toggleLabel}
                </Label>
                <Switch
                  id="toggle-travel"
                  checked={showTravelGuidance}
                  onCheckedChange={setShowTravelGuidance}
                  aria-label={t.travel.toggleLabel}
                />
              </div>
            </div>
            <p className="text-muted-foreground font-medium">
              {language === "en"
                ? new Date(selectedDayData.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })
                : formatDateChichewa(new Date(selectedDayData.date))}
            </p>
          </CardHeader>
          <CardContent className="p-6 space-y-3">
            {showTravelGuidance ? (
              travelGuidance.map((item, index) => (
                <Alert
                  key={index}
                  className={cn("border-l-4 transition-all duration-200 bg-white dark:bg-slate-900", getAlertColor(item.type))}
                >
                  <AlertDescription className="text-sm leading-relaxed font-medium text-slate-700 dark:text-slate-200">
                    {item.text}
                  </AlertDescription>
                </Alert>
              ))
            ) : (
              <p className="text-sm text-muted-foreground italic">{t.travel.hiddenMessage}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function getDayNameChichewa(date: Date): string {
  const days = ["Lamulungu", "Lolemba", "Lachiwiri", "Lachitatu", "Lachinayi", "Lachisanu", "Loweruka"]
  return days[date.getDay()]
}

function formatDateShortChichewa(date: Date): string {
  const months = ["Jan", "Feb", "Mal", "Epu", "Mey", "Jun", "Jul", "Oga", "Sep", "Okt", "Nov", "Dis"]
  return `${months[date.getMonth()]} ${date.getDate()}`
}

function formatDateChichewa(date: Date): string {
  const days = ["Lamulungu", "Lolemba", "Lachiwiri", "Lachitatu", "Lachinayi", "Lachisanu", "Loweruka"]
  const months = [
    "Januware",
    "Febuluwale",
    "Malichi",
    "Epulo",
    "Meyi",
    "Juni",
    "Julayi",
    "Ogasiti",
    "Seputembala",
    "Okutobala",
    "Novembala",
    "Disembala",
  ]
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

function formatWeekRange(language: Language, startDate: Date, endDate: Date): string {
  if (language === "en") {
    const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
    return `${formatter.format(startDate)} - ${formatter.format(endDate)}, ${endDate.getFullYear()}`
  }

  return `${formatDateShortChichewa(startDate)} mpaka ${formatDateShortChichewa(endDate)} ${endDate.getFullYear()}`
}

function getWeeklyInsights(forecast: WeatherData["forecast"]): {
  startDate: Date
  endDate: Date
  avgTemp: number
  totalRainfall: number
  avgHumidity: number
  avgWindSpeed: number
  rainyDays: number
} | null {
  if (!forecast.length) return null

  const startDate = new Date(forecast[0].date)
  const endDate = new Date(forecast[forecast.length - 1].date)

  const totalRainfall = forecast.reduce((sum, day) => sum + day.rainfall, 0)
  const avgTemp =
    forecast.reduce((sum, day) => sum + (day.tempMax + day.tempMin) / 2, 0) / forecast.length
  const avgHumidity = forecast.reduce((sum, day) => sum + day.humidity, 0) / forecast.length
  const avgWindSpeed = forecast.reduce((sum, day) => sum + day.windSpeed, 0) / forecast.length
  const rainyDays = forecast.filter((day) => day.rainfall > 2).length

  return {
    startDate,
    endDate,
    avgTemp,
    totalRainfall,
    avgHumidity,
    avgWindSpeed,
    rainyDays,
  }
}

function getSeasonalContext(month: number, crop: CropType, language: Language): string | null {
  switch (crop) {
    case "maize":
      if (month >= 8 && month <= 10) {
        return language === "en"
          ? "Prepare ridges, rip weeds, and secure seed and basal fertilizer ahead of the November planting rains."
          : "Konzekerani minda: konzekerani mapiri, chotsani udzu, ndi kukonzekera mbewu ndi feteleza musanagwe mvula ya Novembala."
      }
      if (month === 11 || month === 12 || month === 1) {
        return language === "en"
          ? "Primary planting window: target well-spaced stands (75cm x 25cm) and plant within two days of effective rainfall."
          : "Nthawi yayikulu yodzala: sungani mapiri okhala ndi mtunda wa 75cm x 25cm ndipo dzalani mkati mwa masiku awiri atagwa mvula yokwanira."
      }
      if (month === 2 || month === 3) {
        return language === "en"
          ? "Peak vegetative growth: schedule top dressing and aggressive weeding to protect moisture and nutrients."
          : "Nthawi ya kukula kwambiri: ikani feteleza wa pamwamba komanso chotsani udzu nthawi zonse kuti chinyezi ndi michere zisungidwe."
      }
      if (month >= 4 && month <= 6) {
        return language === "en"
          ? "Harvest and curing season: dry cobs to below 13% moisture and store on pallets to prevent mold."
          : "Nthawi yokolola ndi kuumitsa: umitsani chimanga mpaka chikhale pansi pa 13% chinyezi ndipo musunge pa zipangizo zokwezedwa kuti mupewe bowa."
      }
      return language === "en"
        ? "Dry-season field care: repair gullies, rotate with legumes, and plan inputs for the next rains."
        : "Nthawi ya chilala: konzekeretsani minda mwa kukonza zilonda za madzi, dulitsani ndi nyemba, ndiponso konzekeretsani zomwe mukufuna pa nyengo yotsatira."
    case "groundnuts":
      if (month >= 9 && month <= 10) {
        return language === "en"
          ? "Bed preparation period: break compaction and raise ridges 80-90cm apart for good pod development."
          : "Nthawi yokonza minda: phwanye nthaka yolimba ndi kuumba mapiri 80-90cm kuti nsawawa zikule bwino."
      }
      if (month === 11 || month === 12) {
        return language === "en"
          ? "Planting season for groundnuts—use treated seed and avoid replanting old seed to limit aflatoxin risk."
          : "Nthawi yodzala mtedza—gwiritsani ntchito mbeu yokonzedwa ndipo musabwelezenso mbeu yakale kuti muchepetse chiopsezo cha aflatoxin."
      }
      if (month === 1 || month === 2) {
        return language === "en"
          ? "Flowering and pegging stage: keep fields weed-free and apply gypsum (200kg/ha) where available."
          : "Nthawi ya maluwa ndi kuumba nsawawa: sungani minda yopanda udzu ndipo ngati zilipo ikani gypsum (200kg/ha)."
      }
      if (month >= 3 && month <= 4) {
        return language === "en"
          ? "Lift and curing window: harvest once inner pods show brown veins and dry nuts on racks with good airflow."
          : "Nthawi yokolola ndi kuumitsa: kololan mukangowona nsawawa mkati ali ndi mizere yofiira ndipo umitsani pa nsanja zokwezedwa ndi mpweya wokwanira."
      }
      return language === "en"
        ? "Off-season care: grade stored nuts regularly and clear fields for soil-restoring cover crops."
        : "Nthawi yosadzala: yang'anani mtedza mosungidwa pafupipafupi ndipo konzekerani minda ndi zomera zosungira nthaka."
    case "soyabeans":
      if (month >= 9 && month <= 10) {
        return language === "en"
          ? "Pre-planting tasks: treat seed with inoculant orders and prepare ridges 60cm apart for good drainage."
          : "Ntchito musanadzale: konzekerani inoculant pamene mukukonza mbeu ndi kuumba mapiri a 60cm kuti madzi atuluke bwino."
      }
      if (month === 11 || month === 12) {
        return language === "en"
          ? "Recommended planting period for soya—sow within a week of first steady rains and use narrow spacing (45-50cm)."
          : "Nthawi yodzala soya—dzalani mkati mwa sabata mutangogwa mvula yokhazikika ndipo gwiritsani ntchito mtunda wochepa (45-50cm)."
      }
      if (month === 1 || month === 2) {
        return language === "en"
          ? "Nodulation and flowering stage: avoid nitrogen fertilizers, keep two weedings, and scout for rust."
          : "Nthawi ya kupanga mizu ndi maluwa: musagwiritse ntchito feteleza wa nayitrogeni, leketsani udzu kawiri, ndipo yang'anani matenda a rust."
      }
      if (month >= 3 && month <= 4) {
        return language === "en"
          ? "Pod filling: maintain soil moisture with mulch and schedule timely harvesting before pods shatter."
          : "Nthawi ya kudzaza nsawawa: sungani chinyezi cha nthaka ndi phula ndiponso kololani msanga musanayambe kuswa nsawawa."
      }
      return language === "en"
        ? "Post-harvest planning: store grain in airtight containers and plan rotations with maize or cassava."
        : "Nthawi yotsatira yokolola: sungani zamkati mwa mtsuko wosakhawuka mpweya ndipo konzekerani kusinthasintha ndi chimanga kapena chinangwa."
    case "tobacco":
      if (month >= 8 && month <= 9) {
        return language === "en"
          ? "Nursery preparation window: sterilise beds, collect forest soil, and shade with grass mats."
          : "Nthawi yokonza malo a mbeu: phikitsani nthaka, sonkhanitsani nthaka ya m'mitengo, ndiponso phimbani ndi udzu."
      }
      if (month === 10 || month === 11) {
        return language === "en"
          ? "Transplant scheduling—harden seedlings, apply basal fertilizer, and move to fields after soaking rains."
          : "Nthawi yomasamukira kumunda—limbitsitsani mbeu, ikani feteleza woyambira, ndipo musamutseni mutapatsidwa mvula yokwanira."
      }
      if (month === 12 || month === 1) {
        return language === "en"
          ? "Rapid leaf expansion: scout for hornworms and top-dress with CAN when soils are moist."
          : "Nthawi ya kukula kwa masamba: yang'anani tizilombo ta hornworm ndipo ikani CAN pamene nthaka ili ndi chinyezi."
      }
      if (month >= 2 && month <= 4) {
        return language === "en"
          ? "Topping and early curing: maintain barn ventilation and harvest sequentially from lower leaves upward."
          : "Nthawi yodula mphukira ndi kuyamba kuumitsa: sungani mpweya m'nyumba yowumitsira ndipo kololan kuchokera ku masamba akumunsi kupita mmwamba."
      }
      return language === "en"
        ? "Marketing preparation: grade cured leaf carefully and patch curing barns before next rains."
        : "Konzekerani kugulitsa: gawani masamba owumitsidwa mosamala komanso konzekeretsani nyumba za kuumitsira musanabwere mvula yotsatira."
    case "sweetpotatoes":
      if (month >= 8 && month <= 9) {
        return language === "en"
          ? "Vine nursery setup: select clean planting material and establish mother beds on raised ridges."
          : "Kukonza malo a mbewu: sankhani tsinde loyera ndi kukhazikitsa minda ya makolo pa mapiri okwezedwa."
      }
      if (month === 10 || month === 11 || month === 12) {
        return language === "en"
          ? "Peak planting season for vines—plant 25-30cm cuttings on well-drained ridges within two days of rainfall."
          : "Nthawi yayikulu yodzala tsinde—dzalani zidutswa za 25-30cm pa mapiri omwe amataya madzi bwino mkati mwa masiku awiri atagwa mvula."
      }
      if (month === 1 || month === 2) {
        return language === "en"
          ? "Bulking stage: rebuild ridges after heavy rains and scout for sweet potato weevil."
          : "Nthawi ya kukula kwa mbatata: onjezerani nthaka pa mapiri mutagwa mvula zambiri ndipo yang'anani tizilombo ta sweet potato weevil."
      }
      if (month >= 3 && month <= 5) {
        return language === "en"
          ? "Harvest planning: lift roots once skins firm, dry briefly in shade, and market within one week."
          : "Kukonzekera kukolola: kololan mbatata zikangokhala ndi khungu lolimba, umitsani pang'ono m'mthunzi, ndipo mugulitse mkati mwa sabata."
      }
      return language === "en"
        ? "Dry-season management: preserve vines for replanting and rotate fields to manage pests."
        : "Nthawi ya chilala: sungani tsinde kuti muzidzala nthawi ina ndipo sinthani minda kuti muchepetse tizilombo."
  }
}
