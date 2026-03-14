import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Calculator, Home, MapPin, Ruler, Star, TrendingUp, Info } from 'lucide-react';

// Base price per m² by property type (BRL)
const BASE_PRICES: Record<string, number> = {
  apartamento: 8500,
  casa: 6500,
  sala_comercial: 7000,
  galpao: 3500,
  terreno: 2000,
};

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  sala_comercial: 'Sala Comercial',
  galpao: 'Galpão / Industrial',
  terreno: 'Terreno',
};

// State multipliers (relative to average)
const STATE_MULTIPLIERS: Record<string, number> = {
  SP: 1.5,
  RJ: 1.4,
  DF: 1.35,
  SC: 1.1,
  RS: 1.05,
  MG: 1.0,
  PR: 1.05,
  BA: 0.85,
  PE: 0.82,
  CE: 0.80,
  GO: 0.90,
  AM: 0.88,
  PA: 0.80,
  MT: 0.85,
  MS: 0.85,
};

// Condition multipliers
const CONDITION_MULTIPLIERS: Record<string, number> = {
  novo: 1.25,
  excelente: 1.15,
  bom: 1.0,
  regular: 0.85,
  reformar: 0.70,
};

// Construction standard multipliers
const STANDARD_MULTIPLIERS: Record<string, number> = {
  luxo: 1.6,
  alto: 1.25,
  medio: 1.0,
  simples: 0.75,
};

// Amenity multipliers
const AMENITY_MULTIPLIERS: Record<string, number> = {
  piscina: 0.06,
  academia: 0.04,
  playground: 0.03,
  salao_festas: 0.03,
  portaria_24h: 0.05,
  elevador: 0.05,
  varanda: 0.04,
  churrasqueira: 0.03,
  quadra: 0.04,
  sauna: 0.03,
};

const AMENITY_LABELS: Record<string, string> = {
  piscina: 'Piscina',
  academia: 'Academia',
  playground: 'Playground',
  salao_festas: 'Salão de Festas',
  portaria_24h: 'Portaria 24h',
  elevador: 'Elevador',
  varanda: 'Varanda/Sacada',
  churrasqueira: 'Churrasqueira',
  quadra: 'Quadra Esportiva',
  sauna: 'Sauna',
};

interface PricingResult {
  estimatedPrice: number;
  pricePerM2: number;
  minPrice: number;
  maxPrice: number;
  breakdown: { label: string; value: string; impact: 'positive' | 'negative' | 'neutral' }[];
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(Math.round(value));
}

export default function Precificador() {
  const [propertyType, setPropertyType] = useState('');
  const [state, setState] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [totalArea, setTotalArea] = useState('');
  const [usefulArea, setUsefulArea] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [parkingSpots, setParkingSpots] = useState('');
  const [floor, setFloor] = useState('');
  const [propertyAge, setPropertyAge] = useState('');
  const [condition, setCondition] = useState('');
  const [standard, setStandard] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [result, setResult] = useState<PricingResult | null>(null);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities(prev =>
      prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]
    );
  };

  const calculatePrice = () => {
    if (!propertyType || !totalArea || !condition || !standard) return;

    const area = parseFloat(totalArea);
    const basePrice = BASE_PRICES[propertyType] || 6000;
    const stateMultiplier = STATE_MULTIPLIERS[state] || 1.0;
    const conditionMultiplier = CONDITION_MULTIPLIERS[condition] || 1.0;
    const standardMultiplier = STANDARD_MULTIPLIERS[standard] || 1.0;

    // Bedroom bonus
    const bedroomCount = parseInt(bedrooms) || 0;
    const bedroomMultiplier = bedroomCount >= 3 ? 1.08 : bedroomCount === 2 ? 1.04 : 1.0;

    // Parking bonus
    const parkingCount = parseInt(parkingSpots) || 0;
    const parkingMultiplier = 1 + parkingCount * 0.02;

    // Floor bonus (for apartments)
    const floorNum = parseInt(floor) || 0;
    const floorMultiplier = propertyType === 'apartamento' && floorNum > 5
      ? 1 + (Math.min(floorNum, 20) - 5) * 0.005
      : 1.0;

    // Age depreciation
    const age = parseInt(propertyAge) || 0;
    const ageMultiplier = age === 0 ? 1.0 : Math.max(0.6, 1 - age * 0.008);

    // Amenity bonus
    const amenityMultiplier = 1 + selectedAmenities.reduce((sum, a) => sum + (AMENITY_MULTIPLIERS[a] || 0), 0);

    // Neighborhood premium (0.7 to 1.3 range based on manual input context - default 1.0)
    const neighborhoodMultiplier = 1.0;

    const pricePerM2 =
      basePrice *
      stateMultiplier *
      conditionMultiplier *
      standardMultiplier *
      bedroomMultiplier *
      parkingMultiplier *
      floorMultiplier *
      ageMultiplier *
      amenityMultiplier *
      neighborhoodMultiplier;

    const estimatedPrice = pricePerM2 * area;
    const variance = 0.12; // 12% market variance

    const breakdown = [
      { label: 'Tipo do imóvel', value: PROPERTY_TYPE_LABELS[propertyType], impact: 'neutral' as const },
      { label: 'Estado', value: state ? `${stateMultiplier >= 1 ? '+' : ''}${Math.round((stateMultiplier - 1) * 100)}% regional` : 'Padrão nacional', impact: stateMultiplier >= 1 ? 'positive' : 'negative' as const },
      { label: 'Conservação', value: condition === 'novo' || condition === 'excelente' ? `+${Math.round((conditionMultiplier - 1) * 100)}%` : condition === 'reformar' || condition === 'regular' ? `${Math.round((conditionMultiplier - 1) * 100)}%` : 'Padrão', impact: conditionMultiplier >= 1 ? 'positive' : 'negative' as const },
      { label: 'Padrão construtivo', value: standardMultiplier >= 1.2 ? `+${Math.round((standardMultiplier - 1) * 100)}%` : standardMultiplier < 1 ? `${Math.round((standardMultiplier - 1) * 100)}%` : 'Médio', impact: standardMultiplier >= 1 ? 'positive' : 'negative' as const },
      ...(age > 0 ? [{ label: 'Depreciação por idade', value: `${Math.round((ageMultiplier - 1) * 100)}% (${age} anos)`, impact: 'negative' as const }] : []),
      ...(selectedAmenities.length > 0 ? [{ label: 'Itens de lazer', value: `+${Math.round((amenityMultiplier - 1) * 100)}% (${selectedAmenities.length} itens)`, impact: 'positive' as const }] : []),
      ...(parkingCount > 0 ? [{ label: 'Vagas de garagem', value: `+${Math.round((parkingMultiplier - 1) * 100)}%`, impact: 'positive' as const }] : []),
    ];

    setResult({
      estimatedPrice,
      pricePerM2,
      minPrice: estimatedPrice * (1 - variance),
      maxPrice: estimatedPrice * (1 + variance),
      breakdown,
    });
  };

  const canCalculate = propertyType && totalArea && condition && standard;

  return (
    <AppLayout title="Precificador de Imóveis">
      <div className="p-4 space-y-4 pb-24">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
            <Calculator className="w-5 h-5 text-accent-foreground" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Precificador de Imóveis</h2>
            <p className="text-sm text-muted-foreground">Estimativa de valor de mercado</p>
          </div>
        </div>

        {/* Property Type & Location */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Home className="w-4 h-4" /> Tipo e Localização
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo do Imóvel *</Label>
              <Select value={propertyType} onValueChange={setPropertyType}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROPERTY_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Estado (UF)</Label>
                <Select value={state} onValueChange={setState}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(STATE_MULTIPLIERS).map(uf => (
                      <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Bairro / Região</Label>
                <Input
                  placeholder="Ex: Centro"
                  value={neighborhood}
                  onChange={e => setNeighborhood(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dimensions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Ruler className="w-4 h-4" /> Dimensões
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Área Total (m²) *</Label>
                <Input
                  type="number"
                  placeholder="Ex: 120"
                  value={totalArea}
                  onChange={e => setTotalArea(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Área Útil (m²)</Label>
                <Input
                  type="number"
                  placeholder="Ex: 100"
                  value={usefulArea}
                  onChange={e => setUsefulArea(e.target.value)}
                />
              </div>
            </div>

            {propertyType !== 'terreno' && (
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Quartos</Label>
                  <Select value={bedrooms} onValueChange={setBedrooms}>
                    <SelectTrigger>
                      <SelectValue placeholder="-" />
                    </SelectTrigger>
                    <SelectContent>
                      {[0, 1, 2, 3, 4, 5].map(n => (
                        <SelectItem key={n} value={String(n)}>{n === 0 ? 'Studio' : n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Banheiros</Label>
                  <Select value={bathrooms} onValueChange={setBathrooms}>
                    <SelectTrigger>
                      <SelectValue placeholder="-" />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5].map(n => (
                        <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Vagas</Label>
                  <Select value={parkingSpots} onValueChange={setParkingSpots}>
                    <SelectTrigger>
                      <SelectValue placeholder="-" />
                    </SelectTrigger>
                    <SelectContent>
                      {[0, 1, 2, 3, 4].map(n => (
                        <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {propertyType === 'apartamento' && (
              <div className="space-y-2">
                <Label>Andar</Label>
                <Input
                  type="number"
                  placeholder="Ex: 10"
                  value={floor}
                  onChange={e => setFloor(e.target.value)}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quality & Condition */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Star className="w-4 h-4" /> Qualidade e Conservação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Estado de Conservação *</Label>
              <Select value={condition} onValueChange={setCondition}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="novo">Novo / Na planta</SelectItem>
                  <SelectItem value="excelente">Excelente</SelectItem>
                  <SelectItem value="bom">Bom</SelectItem>
                  <SelectItem value="regular">Regular</SelectItem>
                  <SelectItem value="reformar">Precisa reformar</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Padrão Construtivo *</Label>
              <Select value={standard} onValueChange={setStandard}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="luxo">Luxo / Alto padrão</SelectItem>
                  <SelectItem value="alto">Alto</SelectItem>
                  <SelectItem value="medio">Médio</SelectItem>
                  <SelectItem value="simples">Simples / Popular</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Idade do Imóvel (anos)</Label>
              <Input
                type="number"
                placeholder="0 = novo / na planta"
                value={propertyAge}
                onChange={e => setPropertyAge(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Amenities */}
        {propertyType && propertyType !== 'terreno' && propertyType !== 'galpao' && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Itens de Lazer e Estrutura
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(AMENITY_LABELS).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox
                      id={key}
                      checked={selectedAmenities.includes(key)}
                      onCheckedChange={() => toggleAmenity(key)}
                    />
                    <label htmlFor={key} className="text-sm cursor-pointer">{label}</label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Calculate Button */}
        <Button
          className="w-full"
          size="lg"
          onClick={calculatePrice}
          disabled={!canCalculate}
        >
          <Calculator className="w-5 h-5 mr-2" />
          Calcular Estimativa
        </Button>

        {/* Result */}
        {result && (
          <Card className="border-accent">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <span className="text-accent">Estimativa de Valor</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Main price */}
              <div className="text-center p-4 bg-accent/10 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Valor Estimado</p>
                <p className="text-3xl font-bold text-accent">{formatCurrency(result.estimatedPrice)}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {formatCurrency(result.pricePerM2)}/m²
                </p>
              </div>

              {/* Range */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-muted rounded-lg text-center">
                  <p className="text-xs text-muted-foreground">Mínimo</p>
                  <p className="font-semibold text-sm">{formatCurrency(result.minPrice)}</p>
                </div>
                <div className="p-3 bg-muted rounded-lg text-center">
                  <p className="text-xs text-muted-foreground">Máximo</p>
                  <p className="font-semibold text-sm">{formatCurrency(result.maxPrice)}</p>
                </div>
              </div>

              <Separator />

              {/* Breakdown */}
              <div>
                <p className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Info className="w-4 h-4" /> Fatores considerados
                </p>
                <div className="space-y-2">
                  {result.breakdown.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{item.label}</span>
                      <Badge
                        variant={item.impact === 'positive' ? 'default' : item.impact === 'negative' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        {item.value}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Disclaimer */}
              <p className="text-xs text-muted-foreground text-center">
                * Esta estimativa é baseada em parâmetros de mercado e serve como referência. Para avaliação oficial, consulte um corretor de imóveis credenciado (CRECI).
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
