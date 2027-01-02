import type { Car } from '../models/Car';
import type { MileageLog } from '../models/CarDetails';
import packageJson from '../../package.json';
import { getCarOptionLabel } from '../data/carOptions';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openPrintReport(title: string, htmlBody: string, carTitle: string, subtitle: string): void {
  const generatedAt = new Date().toLocaleString();
  const appVersion = packageJson.version || '1.0.0';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1e222a;
      background: #ffffff;
      font-size: 11px;
      line-height: 1.4;
    }
    .header {
      background: #1a73e8;
      color: #ffffff;
      padding: 18px 22px;
      border-radius: 10px;
      margin-bottom: 18px;
    }
    .header-kicker {
      font-size: 9.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #e1eeff;
      margin-bottom: 4px;
    }
    .header-title {
      font-size: 19px;
      font-weight: 800;
      margin: 0;
    }
    .header-sub {
      font-size: 10.5px;
      color: #e1eeff;
      margin-top: 4px;
    }
    .section {
      margin-bottom: 14px;
      break-inside: avoid;
    }
    .section-title {
      font-size: 12px;
      font-weight: 700;
      color: #1a73e8;
      padding-bottom: 4px;
      border-bottom: 1.5px solid #1a73e8;
      margin: 0 0 4px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    td, th {
      padding: 6px 8px;
      border-bottom: 1px solid #dce2ec;
      text-align: left;
      vertical-align: top;
    }
    tr:nth-child(even) td {
      background: #f4f7fc;
    }
    th {
      background: #1a73e8;
      color: #ffffff;
      font-weight: 700;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .kv-label {
      width: 42%;
      color: #646e7d;
    }
    .kv-value {
      font-weight: 600;
      color: #1e222a;
    }
    .summary-bar {
      display: flex;
      gap: 10px;
      margin-bottom: 14px;
    }
    .summary-box {
      flex: 1;
      background: #f4f7fc;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .summary-label {
      font-size: 9px;
      text-transform: uppercase;
      color: #646e7d;
      margin-bottom: 3px;
    }
    .summary-value {
      font-size: 14px;
      font-weight: 800;
      color: #1e222a;
    }
    .credit {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #dce2ec;
      text-align: center;
      font-size: 9.5px;
      color: #646e7d;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-kicker">Auto Analytics &bull; ${escapeHtml(title)}</div>
    <h1 class="header-title">${escapeHtml(carTitle)}</h1>
    ${subtitle ? `<div class="header-sub">${escapeHtml(subtitle)}</div>` : ''}
  </div>
  ${htmlBody}
  <div class="credit">
    Developed by Darius DevWorks &bull; v${escapeHtml(appVersion)} &bull; ${escapeHtml(generatedAt)}
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 1000);
  };
}

export function exportTechnicalSheetPdf(
  car: Car,
  language: 'en' | 'ro',
  opts: {
    formatSpeed: (v: number) => string;
    formatConsumption: (v: number) => string;
  }
): void {
  const carTitle = [car.make, car.model, car.generation, car.engineVariant]
    .filter((s) => s && s.trim() !== '')
    .join(' ') || car.name || 'Vehicle';
  const subtitle = [car.licensePlate, car.vin].filter((s) => s && s.trim() !== '').join('  •  ');
  const ro = language === 'ro';

  const tireSize =
    car.tireWidth > 0 && car.tireAspectRatio > 0 && car.tireDiameter > 0
      ? `${car.tireWidth}/${car.tireAspectRatio} R${car.tireDiameter}`
      : '';

  const rawSections: { title: string; rows: [string, string][] }[] = [
    {
      title: ro ? 'Identitate' : 'Identity',
      rows: [
        [ro ? 'Marcă' : 'Make', car.make],
        [ro ? 'Model' : 'Model', car.model],
        [ro ? 'Generație' : 'Generation', car.generation],
        [ro ? 'Motorizare' : 'Engine Variant', car.engineVariant],
        [ro ? 'An' : 'Year', car.year > 0 ? String(car.year) : ''],
        [ro ? 'Număr înmatriculare' : 'License Plate', car.licensePlate],
        ['VIN', car.vin],
        [ro ? 'Culoare' : 'Color', car.color ? getCarOptionLabel(car.color, language) : ''],
        [ro ? 'Caroserie' : 'Vehicle Type', car.vehicleType ? getCarOptionLabel(car.vehicleType, language) : ''],
        [ro ? 'Țară fabricație' : 'Country', car.manufacturingCountry],
      ],
    },
    {
      title: ro ? 'Motor' : 'Engine',
      rows: [
        [ro ? 'Capacitate cilindrică' : 'Engine Size', car.engineSize ? `${car.engineSize} cc` : ''],
        [ro ? 'Combustibil' : 'Fuel Type', car.fuelType ? getCarOptionLabel(car.fuelType, language) : ''],
        [ro ? 'Sistem injecție' : 'Fuel System', car.fuelSystem ? getCarOptionLabel(car.fuelSystem, language) : ''],
        [ro ? 'Aspirație' : 'Aspiration', car.aspiration ? getCarOptionLabel(car.aspiration, language) : ''],
        [ro ? 'Putere' : 'Power', car.power > 0 ? `${car.power} ${car.powerUnit || 'hp'}` : ''],
        [ro ? 'Cuplu' : 'Torque', car.torque > 0 ? `${car.torque} Nm` : ''],
        [ro ? 'Cod motor' : 'Engine Code', car.engineCode],
        [ro ? 'Orientare motor' : 'Engine Layout', car.engineLayout ? getCarOptionLabel(car.engineLayout, language) : ''],
        [ro ? 'Cilindri' : 'Cylinders', car.numberOfCylinders > 0 ? String(car.numberOfCylinders) : ''],
        [ro ? 'Supape / Cilindru' : 'Valves / Cylinder', car.valvesPerCylinder > 0 ? String(car.valvesPerCylinder) : ''],
        [
          ro ? 'Total Valve' : 'Total Valves',
          car.numberOfCylinders > 0 && car.valvesPerCylinder > 0
            ? String(car.numberOfCylinders * car.valvesPerCylinder)
            : '',
        ],
        [ro ? 'Distribuție' : 'Valvetrain', car.valvetrain ?? ''],
        [ro ? 'Configurație cilindri' : 'Cylinder Layout', car.cylinderLayout ? getCarOptionLabel(car.cylinderLayout, language) : ''],
      ],
    },
    {
      title: ro ? 'Emisii' : 'Emissions',
      rows: [
        [ro ? 'Normă de poluare' : 'Emission Standard', car.emissionStandard ? getCarOptionLabel(car.emissionStandard, language) : ''],
        [ro ? 'Filtru particule' : 'Particulate Filter', car.particulateFilter && car.particulateFilter.toLowerCase() !== 'none' ? car.particulateFilter : ''],
        ['AdBlue', car.fuelType === 'Diesel' && car.adBlue ? (ro ? 'Da' : 'Yes') : ''],
        ['CO2', car.co2Emissions > 0 ? `${car.co2Emissions} g/km` : ''],
        [ro ? 'Consum mixt' : 'Combined', car.fuelConsumptionCombined > 0 ? opts.formatConsumption(car.fuelConsumptionCombined) : ''],
        [ro ? 'Consum urban' : 'Urban', car.fuelConsumptionUrban > 0 ? opts.formatConsumption(car.fuelConsumptionUrban) : ''],
        [ro ? 'Consum extra-urban' : 'Extra-urban', car.fuelConsumptionExtraUrban > 0 ? opts.formatConsumption(car.fuelConsumptionExtraUrban) : ''],
      ],
    },
    {
      title: ro ? 'Transmisie' : 'Transmission',
      rows: [
        [ro ? 'Cutie viteze' : 'Gearbox', car.gearboxType ? getCarOptionLabel(car.gearboxType, language) : ''],
        [ro ? 'Trepte' : 'Gears', car.gears],
        [ro ? 'Tracțiune' : 'Drivetrain', car.drivetrain ? getCarOptionLabel(car.drivetrain, language) : ''],
        [ro ? 'Viteză maximă' : 'Top Speed', car.topSpeed > 0 ? opts.formatSpeed(car.topSpeed) : ''],
        ['0-100 km/h', car.acceleration0to100 > 0 ? `${car.acceleration0to100} s` : ''],
      ],
    },
    {
      title: ro ? 'Dimensiuni' : 'Dimensions',
      rows: [
        [ro ? 'Lungime' : 'Length', car.length > 0 ? `${car.length} mm` : ''],
        [ro ? 'Lățime' : 'Width', car.width > 0 ? `${car.width} mm` : ''],
        [ro ? 'Înălțime' : 'Height', car.height > 0 ? `${car.height} mm` : ''],
        [ro ? 'Ampatament' : 'Wheelbase', car.wheelbase > 0 ? `${car.wheelbase} mm` : ''],
        [ro ? 'Masă' : 'Weight', car.weight > 0 ? `${car.weight} kg` : ''],
        [ro ? 'Uși' : 'Doors', car.numberOfDoors > 0 ? String(car.numberOfDoors) : ''],
        [ro ? 'Locuri' : 'Seats', car.numberOfSeats > 0 ? String(car.numberOfSeats) : ''],
        [ro ? 'Portbagaj' : 'Boot Space', car.bootSpace > 0 ? `${car.bootSpace} L` : ''],
        [ro ? 'Rezervor' : 'Fuel Tank', car.fuelTankCapacity > 0 ? `${car.fuelTankCapacity} L` : ''],
        [ro ? 'Baterie' : 'Battery', car.batteryCapacity > 0 ? `${car.batteryCapacity} kWh` : ''],
      ],
    },
    {
      title: ro ? 'Șasiu' : 'Chassis',
      rows: [
        [ro ? 'Suspensie față' : 'Front Suspension', car.frontSuspension ? getCarOptionLabel(car.frontSuspension, language) : ''],
        [ro ? 'Suspensie spate' : 'Rear Suspension', car.rearSuspension ? getCarOptionLabel(car.rearSuspension, language) : ''],
        [ro ? 'Frâne față' : 'Front Brakes', car.frontBrakes ? getCarOptionLabel(car.frontBrakes, language) : ''],
        [ro ? 'Frâne spate' : 'Rear Brakes', car.rearBrakes ? getCarOptionLabel(car.rearBrakes, language) : ''],
        [ro ? 'Anvelope' : 'Tires', tireSize],
      ],
    },
    {
      title: ro ? 'Siguranță' : 'Safety',
      rows: [
        ['Airbags', car.airbags > 0 ? String(car.airbags) : ''],
        ['Euro NCAP', car.euroNcapStars >= 1 && car.euroNcapStars <= 5 ? `${car.euroNcapStars} / 5` : ''],
        [ro ? 'Sisteme' : 'Systems', car.equipments.map((id) => getCarOptionLabel(id, language)).join(', ')],
      ],
    },
  ];

  const sections = rawSections
    .map((sec) => ({
      title: sec.title,
      rows: sec.rows.filter(([, v]) => v && v.trim() !== '' && v !== '-'),
    }))
    .filter((sec) => sec.rows.length > 0);

  const body = sections
    .map(
      (sec) => `
      <div class="section">
        <div class="section-title">${escapeHtml(sec.title)}</div>
        <table>
          ${sec.rows
            .map(
              ([k, v]) => `<tr><td class="kv-label">${escapeHtml(k)}</td><td class="kv-value">${escapeHtml(v)}</td></tr>`
            )
            .join('')}
        </table>
      </div>`
    )
    .join('');

  openPrintReport(ro ? 'Fișă tehnică' : 'Technical Sheet', body, carTitle, subtitle);
}

export function exportMileageHistoryPdf(
  car: Car,
  logs: MileageLog[],
  language: 'en' | 'ro',
  convertDistance: (km: number) => number,
  distanceLabel: string
): void {
  const carTitle = [car.make, car.model, car.generation]
    .filter((s) => s && s.trim() !== '')
    .join(' ') || car.name || 'Vehicle';
  const subtitle = [car.licensePlate, car.vin].filter((s) => s && s.trim() !== '').join('  •  ');
  const ro = language === 'ro';

  const sorted = [...logs].sort((a, b) => b.date.getTime() - a.date.getTime());
  const latest = sorted.length > 0 ? Math.round(convertDistance(sorted[0].km)) : 0;
  const oldest = sorted.length > 0 ? Math.round(convertDistance(sorted[sorted.length - 1].km)) : 0;
  const range = Math.max(0, latest - oldest);

  const summaryHtml =
    sorted.length > 0
      ? `<div class="summary-bar">
          <div class="summary-box">
            <div class="summary-label">${ro ? 'Ultimul' : 'Latest'}</div>
            <div class="summary-value">${latest} ${escapeHtml(distanceLabel)}</div>
          </div>
          <div class="summary-box">
            <div class="summary-label">${ro ? 'Înregistrări' : 'Records'}</div>
            <div class="summary-value">${sorted.length}</div>
          </div>
          <div class="summary-box">
            <div class="summary-label">${ro ? 'Distanță acoperită' : 'Range'}</div>
            <div class="summary-value">${range} ${escapeHtml(distanceLabel)}</div>
          </div>
        </div>`
      : '';

  const rowsHtml = sorted
    .map((log, i) => {
      const cur = Math.round(convertDistance(log.km));
      const prevLog = sorted[i + 1];
      const delta = prevLog
        ? (() => {
            const diff = cur - Math.round(convertDistance(prevLog.km));
            return `${diff >= 0 ? '+' : ''}${diff} ${distanceLabel}`;
          })()
        : '—';
      const dateStr = log.date.toLocaleDateString();
      return `<tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(dateStr)}</td>
        <td class="kv-value">${cur} ${escapeHtml(distanceLabel)}</td>
        <td>${escapeHtml(delta)}</td>
      </tr>`;
    })
    .join('');

  const body = `${summaryHtml}
    <table>
      <thead>
        <tr>
          <th style="width: 10%;">#</th>
          <th style="width: 34%;">${ro ? 'Data' : 'Date'}</th>
          <th style="width: 30%;">${ro ? 'Kilometraj' : 'Odometer'}</th>
          <th style="width: 26%;">Delta</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;

  openPrintReport(ro ? 'Istoric kilometraj' : 'Mileage History', body, carTitle, subtitle);
}
