
import React, { useState, useCallback, useRef, useEffect, FC } from 'react';
import { Model, Prediction, DataRow } from './types';
import { MODELS } from './constants';
import { MoleculeIcon, LungIcon, DnaIcon, UploadCloudIcon, ChevronDownIcon, XIcon, CheckCircleIcon, AlertTriangleIcon } from './components/Icons';

// --- Type Augmentation for SheetJS ---
declare var XLSX: any;

// --- Helper Functions ---
const parseCSV = (content: string): DataRow[] => {
  const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
  if (lines.length < 2) return [];

  const getDelimiter = (header: string) => {
    if (header.includes('\t')) return '\t';
    if (header.includes(';')) return ';';
    return ',';
  };
  
  const delimiter = getDelimiter(lines[0]);
  const headers = lines[0].split(delimiter).map(h => h.trim().replace(/"/g, ''));
  const data = lines.slice(1).map(line => {
    // A more robust CSV parsing logic
    const values = line.split(delimiter);
    return headers.reduce<DataRow>((obj, header, index) => {
      obj[header] = values[index]?.trim().replace(/"/g, '') || '';
      return obj;
    }, {});
  });
  return data;
};

const parseXLSX = (file: File): Promise<DataRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        resolve(json);
      } catch (err) {
        reject(new Error("Failed to parse Excel file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read Excel file."));
    reader.readAsArrayBuffer(file);
  });
};


// --- UI Components ---
const Card: FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={`bg-white rounded-2xl shadow-lg transition-all duration-300 ease-in-out ${className}`}>
    {children}
  </div>
);

const Button: FC<{ children: React.ReactNode; onClick: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' }> = ({ children, onClick, disabled = false, variant = 'primary' }) => {
  const baseClasses = "px-6 py-3 rounded-lg font-semibold text-base transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none";
  const variantClasses = {
    primary: "bg-[#007AFF] text-white hover:bg-[#0051D5] focus:ring-[#007AFF] shadow-md hover:shadow-lg transform hover:-translate-y-0.5",
    secondary: "bg-transparent text-[#007AFF] border-2 border-[#007AFF] hover:bg-blue-50"
  };

  return (
    <button onClick={onClick} disabled={disabled} className={`${baseClasses} ${variantClasses[variant]}`}>
      {children}
    </button>
  );
};

// --- Main App ---
export default function App() {
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<DataRow[] | null>(null);
  const [predictions, setPredictions] = useState<Prediction[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  
  const mainContentRef = useRef<HTMLDivElement>(null);

  const resetState = () => {
    setUploadedFile(null);
    setParsedData(null);
    setPredictions(null);
    setError(null);
    setValidationErrors([]);
  };

  const handleModelSelect = (model: Model) => {
    setSelectedModel(model);
    resetState();
  };
  
  useEffect(() => {
    if (parsedData && selectedModel) {
      const headers = Object.keys(parsedData[0] || {});
      const missing = selectedModel.requiredDescriptors.filter(d => !headers.includes(d));
      setValidationErrors(missing);
    }
  }, [parsedData, selectedModel]);

  const handleFileChange = useCallback(async (file: File | null) => {
    if (file) {
      setUploadedFile(file);
      setError(null);
      setPredictions(null);
      setIsLoading(true);

      try {
        let data: DataRow[] = [];
        if (file.name.endsWith('.xlsx')) {
          data = await parseXLSX(file);
        } else if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
          const content = await file.text();
          data = parseCSV(content);
        } else {
            throw new Error("Unsupported file type. Please upload a CSV, TXT, or XLSX file.");
        }

        if (data.length === 0) {
          throw new Error("Could not parse file or file is empty. Please ensure it has a header and data.");
        }
        setParsedData(data);
      } catch (err: any) {
        setError(err.message || "An error occurred while processing the file.");
        setParsedData(null);
      } finally {
          setIsLoading(false);
      }

    } else {
        resetState();
    }
  }, []);

  const handleGeneratePredictions = () => {
    if (!parsedData) return;
    setIsLoading(true);
    setError(null);
    setTimeout(() => {
      const newPredictions: Prediction[] = parsedData.map((row, index) => ({
        row: index + 1,
        identifier: (row['NAME'] || row['SMILES'] || `Row ${index + 1}`) as string,
        value: Math.random() > 0.5 ? 1 : 0,
      }));
      setPredictions(newPredictions);
      setIsLoading(false);
    }, 2000);
  };
  
  const handleScrollToContent = () => {
    mainContentRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const isPredictionDisabled = !selectedModel || !parsedData || validationErrors.length > 0 || isLoading;

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" }}>
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-[#D2D2D7]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <svg className="h-8 w-8 text-[#007AFF]" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" clipRule="evenodd" d="M14 0C21.732 0 28 6.26801 28 14C28 21.732 21.732 28 14 28C6.26801 28 0 21.732 0 14C0 6.26801 6.26801 0 14 0ZM14 4.5C8.20101 4.5 3.5 9.20101 3.5 15C3.5 20.799 8.20101 25.5 14 25.5C19.799 25.5 24.5 20.799 24.5 15C24.5 9.20101 19.799 4.5 14 4.5Z" fill="currentColor"/></svg>
              <h1 className="text-xl font-semibold tracking-tight">AOP-linked PFAS Toxicity Prediction</h1>
            </div>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#6E6E73] hover:text-[#007AFF] transition-colors">About</a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        {/* Hero Section */}
        <section className="text-center py-16">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter leading-tight mb-4">
            AOP-linked PFAS Toxicity Prediction
          </h1>
          <p className="text-lg md:text-xl text-[#6E6E73] max-w-2xl mx-auto mb-8">
            An intuitive platform for predicting PFAS toxicity through Adverse Outcome Pathways.
          </p>
          <button onClick={handleScrollToContent} className="bg-[#007AFF] text-white px-8 py-3 rounded-xl font-semibold text-lg transition-all duration-300 ease-in-out hover:bg-[#0051D5] shadow-lg hover:shadow-xl transform hover:-translate-y-1">
            Get Started
          </button>
        </section>

        <div ref={mainContentRef} className="space-y-12">
          {/* Step 1: Model Selection */}
          <section>
            <h2 className="text-3xl font-bold tracking-tight mb-2">Step 1: Choose Your Model</h2>
            <p className="text-[#6E6E73] mb-8">Select one of the three AOP-informed bioassay models to begin.</p>
            <div className="grid md:grid-cols-3 gap-6">
              {MODELS.map(model => (
                <ModelCard key={model.id} model={model} isSelected={selectedModel?.id === model.id} onSelect={handleModelSelect} />
              ))}
            </div>
          </section>

          {selectedModel && (
            <>
              {/* Step 2: Descriptors */}
              <section>
                 <DescriptorDisplay model={selectedModel} />
              </section>
              
              {/* Step 3: Upload */}
              <section>
                <h2 className="text-3xl font-bold tracking-tight mb-2">Step 3: Upload Your Data</h2>
                <p className="text-[#6E6E73] mb-8">Drag and drop your dataset file or click to browse. Supported formats: Excel, CSV, TXT.</p>
                <FileUploader onFileChange={handleFileChange} uploadedFile={uploadedFile} />
                {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg flex items-center gap-2"><AlertTriangleIcon className="w-5 h-5"/>{error}</div>}
              </section>

              {/* Validation & Preview */}
              {parsedData && (
                <section>
                  <h3 className="text-2xl font-semibold tracking-tight mb-4">Data Validation & Preview</h3>
                  {validationErrors.length > 0 ? (
                    <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-r-lg" role="alert">
                      <p className="font-bold">Missing Descriptors</p>
                      <p>Your file is missing the following {validationErrors.length} required columns for model {selectedModel.name}:</p>
                      <ul className="list-disc list-inside mt-2 text-sm">
                        {validationErrors.slice(0, 5).map(e => <li key={e}>{e}</li>)}
                        {validationErrors.length > 5 && <li>...and {validationErrors.length - 5} more.</li>}
                      </ul>
                    </div>
                  ) : (
                    <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 rounded-r-lg" role="alert">
                       <p className="font-bold flex items-center gap-2"><CheckCircleIcon className="w-5 h-5" /> All {selectedModel.requiredDescriptors.length} required descriptors are present.</p>
                    </div>
                  )}
                  <div className="mt-6">
                    <DataPreview data={parsedData} />
                  </div>
                </section>
              )}

              {/* Generate Button */}
              <section className="text-center">
                <Button onClick={handleGeneratePredictions} disabled={isPredictionDisabled}>
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Generating Predictions...
                    </div>
                  ) : 'Generate Predictions'}
                </Button>
                 {isPredictionDisabled && !isLoading && <p className="text-sm text-gray-500 mt-2">Please select a model, upload a valid file, and ensure all descriptors are present.</p>}
              </section>
              
              {/* Results */}
              {predictions && <ResultsSection predictions={predictions} originalData={parsedData!} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// --- Child Components ---
const ModelCard: FC<{ model: Model; isSelected: boolean; onSelect: (model: Model) => void; }> = ({ model, isSelected, onSelect }) => {
  const icons = {
    'AID-1030': <MoleculeIcon className="w-12 h-12 text-blue-500"/>,
    'AID-504444': <LungIcon className="w-12 h-12 text-purple-500"/>,
    'AID-588855': <DnaIcon className="w-12 h-12 text-green-500"/>,
  };

  return (
    <div 
      className={`p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform ${isSelected ? 'border-blue-500 bg-blue-50 shadow-lg scale-105' : 'border-transparent bg-white hover:-translate-y-1 hover:shadow-xl shadow-md'}`}
      onClick={() => onSelect(model)}
    >
      <div className="flex justify-center mb-4">{icons[model.id]}</div>
      <h3 className="text-xl font-bold text-center text-[#1D1D1F]">{model.name}</h3>
      <p className="text-sm text-center text-[#6E6E73] mt-1">{model.description}</p>
      <div className="text-center mt-4 space-y-2 text-sm">
        <p className="text-gray-500">{model.features} Features</p>
        <p className="bg-gray-100 text-gray-700 font-medium py-1 px-2 rounded-full inline-block">{model.modelType}</p>
      </div>
    </div>
  );
};

const DescriptorDisplay: FC<{ model: Model }> = ({ model }) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(model.requiredDescriptors.join(', '));
    };

    const handleDownloadTemplate = () => {
        const headers = ['NAME', ...model.requiredDescriptors].join(',');
        const blob = new Blob([headers], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `${model.id}_template.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <Card className="p-0 overflow-hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center p-6 text-left">
                <h2 className="text-2xl font-semibold tracking-tight">Step 2: Review Required Descriptors</h2>
                <ChevronDownIcon className={`w-6 h-6 text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="px-6 pb-6">
                    <p className="text-[#6E6E73] mb-4">Your dataset must include these {model.features} molecular descriptors:</p>
                    <div className="max-h-60 overflow-y-auto bg-gray-50 p-4 rounded-lg">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                           {model.requiredDescriptors.map(d => (
                               <span key={d} className="bg-gray-200 text-gray-800 text-xs font-mono px-2 py-1 rounded-md">{d}</span>
                           ))}
                        </div>
                    </div>
                    <div className="mt-4 flex gap-4">
                       <Button onClick={handleCopy} variant="secondary">Copy List</Button>
                       <Button onClick={handleDownloadTemplate} variant="secondary">Download Template</Button>
                    </div>
                </div>
            )}
        </Card>
    );
};

const FileUploader: FC<{ onFileChange: (file: File | null) => void; uploadedFile: File | null; }> = ({ onFileChange, uploadedFile }) => {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
    const handleDragIn = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragOut = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFileChange(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };

    const handleClick = () => fileInputRef.current?.click();

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            onFileChange(e.target.files[0]);
        }
    };

    if (uploadedFile) {
        return (
            <Card className="p-6 flex items-center justify-between">
                <div>
                    <p className="font-semibold">{uploadedFile.name}</p>
                    <p className="text-sm text-gray-500">{(uploadedFile.size / 1024).toFixed(2)} KB</p>
                </div>
                <button onClick={() => onFileChange(null)} className="p-2 rounded-full hover:bg-gray-200 transition-colors">
                    <XIcon className="w-6 h-6 text-gray-600"/>
                </button>
            </Card>
        );
    }

    return (
        <div 
            onDragEnter={handleDragIn} 
            onDragLeave={handleDragOut} 
            onDragOver={handleDrag} 
            onDrop={handleDrop}
            onClick={handleClick}
            className={`p-12 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all duration-300 ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}`}
        >
            <input ref={fileInputRef} type="file" className="hidden" accept=".csv,.txt,.xlsx" onChange={handleFileSelect} />
            <UploadCloudIcon className="w-12 h-12 mx-auto text-gray-400 mb-4"/>
            <p className="font-semibold">Drag and drop your file here</p>
            <p className="text-gray-500">or click to browse</p>
            <p className="text-xs text-gray-400 mt-2">Supported: Excel, CSV, TXT</p>
        </div>
    );
};

const DataPreview: FC<{ data: DataRow[] }> = ({ data }) => (
    <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
        <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
             <h4 className="font-semibold">Preview: your_dataset</h4>
             <span className="text-sm bg-gray-200 text-gray-700 px-2 py-1 rounded-full font-medium">{data.length} Rows</span>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="bg-gray-100">
                    <tr>{Object.keys(data[0] || {}).slice(0,5).map(h => <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>)}</tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {data.slice(0, 10).map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                            {Object.values(row).slice(0,5).map((val, j) => <td key={j} className="px-4 py-3 text-gray-700 truncate max-w-xs">{String(val)}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

const PieChart: FC<{ toxic: number; nontoxic: number }> = ({ toxic, nontoxic }) => {
  const total = toxic + nontoxic;
  if (total === 0) return null;

  const toxicPercent = (toxic / total) * 100;
  
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const toxicStrokeDashoffset = circumference * (1 - toxicPercent / 100);

  return (
    <div className="relative w-48 h-48 flex items-center justify-center">
      <svg className="w-full h-full" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#E5F9ED" strokeWidth="20" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#34C759" // Non-toxic color
          strokeWidth="20"
          strokeDasharray={circumference}
          strokeDashoffset={toxicStrokeDashoffset}
          transform="rotate(-90 60 60)"
        />
         <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#FFE5E5"
          strokeWidth="20"
          strokeDasharray={circumference}
          strokeDashoffset={-circumference * (toxicPercent/100)}
          transform="rotate(-90 60 60)"
        />
         <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#FF3B30" // Toxic color
          strokeWidth="20"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1-toxicPercent/100)}
          transform="rotate(-90 60 60) scale(1, -1) translate(0, -120)"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-[#1D1D1F]">{total}</span>
        <span className="text-sm text-[#6E6E73]">Total</span>
      </div>
    </div>
  );
};


const ResultsSection: FC<{ predictions: Prediction[]; originalData: DataRow[] }> = ({ predictions, originalData }) => {
    const toxicCount = predictions.filter(p => p.value === 1).length;
    const nontoxicCount = predictions.length - toxicCount;
    const toxicPercent = (toxicCount / predictions.length * 100).toFixed(1);
    const nontoxicPercent = (nontoxicCount / predictions.length * 100).toFixed(1);

    const downloadFile = (content: string, fileName: string, contentType: string) => {
      const blob = new Blob([content], { type: contentType });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const handleDownload = (format: 'csv' | 'txt') => {
        const dataWithPredictions = originalData.map((row, index) => ({
          ...row,
          Toxicity: predictions[index].value === 1 ? 'Toxic' : 'Non-toxic'
        }));
        
        if (format === 'csv') {
          const headers = Object.keys(dataWithPredictions[0]);
          const csvContent = [
            headers.join(','),
            ...dataWithPredictions.map(row => headers.map(h => {
              const val = row[h as keyof typeof row];
              return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
            }).join(','))
          ].join('\n');
          downloadFile(csvContent, 'predictions.csv', 'text/csv;charset=utf-8;');
        } else { // txt
          const txtContent = dataWithPredictions.map(row => JSON.stringify(row)).join('\n');
          downloadFile(txtContent, 'predictions.txt', 'text/plain;charset=utf-8;');
        }
    };

    return (
        <section className="space-y-8">
            <h2 className="text-3xl font-bold tracking-tight">Results</h2>
            <Card className="p-6">
                <div className="flex flex-col md:flex-row items-center justify-around gap-8">
                    <PieChart toxic={toxicCount} nontoxic={nontoxicCount} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full md:w-auto">
                        <div className="text-center">
                            <p className="text-lg text-[#FF3B30]">Toxic</p>
                            <p className="text-5xl font-bold text-[#FF3B30] mt-2">{toxicCount}</p>
                            <p className="text-base text-gray-500 mt-1">{toxicPercent}%</p>
                        </div>
                        <div className="text-center">
                             <p className="text-lg text-[#34C759]">Non-toxic</p>
                            <p className="text-5xl font-bold text-[#34C759] mt-2">{nontoxicCount}</p>
                            <p className="text-base text-gray-500 mt-1">{nontoxicPercent}%</p>
                        </div>
                    </div>
                </div>
            </Card>

            <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
                            <th className="px-4 py-3 text-left font-medium text-gray-600">Identifier</th>
                            <th className="px-4 py-3 text-left font-medium text-gray-600">Prediction</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {predictions.slice(0, 10).map(p => (
                             <tr key={p.row} className="hover:bg-gray-50">
                                 <td className="px-4 py-3 text-gray-500">{p.row}</td>
                                 <td className="px-4 py-3 text-gray-700 font-mono truncate max-w-xs">{p.identifier}</td>
                                 <td className="px-4 py-3">
                                     {p.value === 1 ? (
                                         <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">● Toxic</span>
                                     ) : (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">○ Non-toxic</span>
                                     )}
                                 </td>
                             </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {predictions.length > 10 && <p className="text-center text-gray-500">Showing first 10 of {predictions.length} results.</p>}

            <div className="text-center space-y-4 pt-4">
                <h3 className="text-xl font-semibold">Export Results</h3>
                <div className="flex justify-center gap-4">
                    <Button onClick={() => handleDownload('csv')} variant="secondary">Download CSV</Button>
                    <Button onClick={() => handleDownload('txt')} variant="secondary">Download TXT</Button>
                </div>
            </div>
        </section>
    );
};
