const Devis = require('../models/Devis');
const User = require('../models/User');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Helper function to convert number to French text
const convertNumberToFrench = (number) => {
  if (number === 0) return 'zéro';
  
  const ones = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  
  const convertHundreds = (num) => {
    let result = '';
    const hundreds = Math.floor(num / 100);
    const remainder = num % 100;
    
    if (hundreds > 0) {
      if (hundreds === 1) {
        result += 'cent';
      } else {
        result += ones[hundreds] + ' cent';
      }
      if (hundreds > 1 && remainder === 0) {
        result += 's';
      }
    }
    
    if (remainder > 0) {
      if (result) result += ' ';
      
      if (remainder < 10) {
        result += ones[remainder];
      } else if (remainder < 20) {
        result += teens[remainder - 10];
      } else {
        const tensDigit = Math.floor(remainder / 10);
        const onesDigit = remainder % 10;
        
        if (tensDigit === 7) {
          // 70-79: soixante-dix, soixante et onze, soixante-douze, etc.
          result += 'soixante';
          if (onesDigit === 0) {
            result += '-dix';
          } else if (onesDigit === 1) {
            result += ' et onze';
          } else {
            result += '-' + teens[onesDigit - 1];
          }
        } else if (tensDigit === 9) {
          // 90-99: quatre-vingt-dix, quatre-vingt-onze, etc.
          result += 'quatre-vingt';
          if (onesDigit === 0) {
            result += '-dix';
          } else {
            // For 91-99, we need: quatre-vingt + (10 + onesDigit in teens format)
            result += '-' + teens[onesDigit]; // Direct teens index, not onesDigit-1
          }
        } else {
          // Regular tens: 20-69, 80-89
          result += tens[tensDigit];
          if (tensDigit === 8 && onesDigit === 0) {
            result += 's'; // quatre-vingts
          }
          if (onesDigit > 0) {
            if (onesDigit === 1 && (tensDigit === 2 || tensDigit === 3 || tensDigit === 4 || tensDigit === 5 || tensDigit === 6)) {
              result += ' et un';
            } else {
              result += '-' + ones[onesDigit];
            }
          }
        }
      }
    }
    
    return result;
  };
  
  const convertThousands = (num) => {
    if (num === 0) return '';
    if (num === 1) return 'mille';
    return convertHundreds(num) + ' mille';
  };
  
  const convertMillions = (num) => {
    if (num === 0) return '';
    if (num === 1) return 'un million';
    return convertHundreds(num) + ' millions';
  };
  
  let result = '';
  const integerPart = Math.floor(Math.abs(number));
  const decimalPart = Math.round((Math.abs(number) - integerPart) * 1000);
  
  if (integerPart >= 1000000) {
    const millions = Math.floor(integerPart / 1000000);
    result += convertMillions(millions);
    const remainder = integerPart % 1000000;
    if (remainder > 0) {
      result += ' ';
      if (remainder >= 1000) {
        const thousands = Math.floor(remainder / 1000);
        result += convertThousands(thousands);
        const finalRemainder = remainder % 1000;
        if (finalRemainder > 0) {
          result += ' ' + convertHundreds(finalRemainder);
        }
      } else {
        result += convertHundreds(remainder);
      }
    }
  } else if (integerPart >= 1000) {
    const thousands = Math.floor(integerPart / 1000);
    result += convertThousands(thousands);
    const remainder = integerPart % 1000;
    if (remainder > 0) {
      result += ' ' + convertHundreds(remainder);
    }
  } else {
    result = convertHundreds(integerPart);
  }
  
  // Add currency
  if (integerPart === 1) {
    result += ' dinar';
  } else {
    result += ' dinars';
  }
  
  // Add decimal part (millimes)
  if (decimalPart > 0) {
    result += ' ';
    result += convertHundreds(decimalPart);
    if (decimalPart === 1) {
      result += ' millime';
    } else {
      result += ' millimes';
    }
  }
  
  return result.charAt(0).toUpperCase() + result.slice(1);
};

// @desc    Get all devis
// @route   GET /api/devis
// @access  Private
const getAllDevis = async (req, res) => {
  try {
    const { status, page = 1, limit = 10, search } = req.query;
    
    const options = { page: parseInt(page), limit: parseInt(limit) };
    if (status && status !== 'all') options.status = status;
    if (search) options.search = search;

    const devisList = await Devis.findAll(options);
    const total = await Devis.count(options);

    // Get user info for each devis
    const devisWithUsers = await Promise.all(
      devisList.map(async (devis) => {
        const user = await User.findById(devis.createdBy);
        return {
          ...devis,
          createdBy: user ? { id: user.id, name: user.name, email: user.email } : null
        };
      })
    );

    res.json({
      devis: devisWithUsers,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    console.error('Error fetching devis:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single devis
// @route   GET /api/devis/:id
// @access  Private
const getDevis = async (req, res) => {
  try {
    const devis = await Devis.findById(req.params.id);
    
    if (!devis) {
      return res.status(404).json({ message: 'Devis not found' });
    }

    // Get user info
    const user = await User.findById(devis.createdBy);
    devis.createdBy = user ? { id: user.id, name: user.name, email: user.email } : null;

    res.json(devis);
  } catch (error) {
    console.error('Error fetching devis:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new devis
// @route   POST /api/devis
// @access  Private
const createDevis = async (req, res) => {
  try {
    const { devisId, client_name, client_address, client_phone, validUntil, items } = req.body;
    
    // Validate devisId
    if (!devisId || !devisId.trim()) {
      return res.status(400).json({ 
        message: 'Devis number is required' 
      });
    }

    // Check if devis number already exists
    const existingDevis = await Devis.findOne({ devisId: devisId.trim() });
    if (existingDevis) {
      return res.status(400).json({ 
        message: 'Devis number already exists. Please choose a different number.' 
      });
    }

    // Validate required fields
    if (!client_name || !client_address) {
      return res.status(400).json({ 
        message: 'Client information is required (name and address)' 
      });
    }
    
    if (!validUntil) {
      return res.status(400).json({ 
        message: 'Valid until date is required' 
      });
    }
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        message: 'At least one item is required' 
      });
    }

    // Validate each item
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.designation || !item.designation.trim()) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Designation is required` 
        });
      }
      if (!item.quantity || item.quantity <= 0) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Valid quantity is required` 
        });
      }
      if (item.unitPriceHT === undefined || item.unitPriceHT < 0) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Valid unit price is required` 
        });
      }
      if (item.tvaRate === undefined || item.tvaRate < 0 || item.tvaRate > 100) {
        return res.status(400).json({ 
          message: `Item ${i + 1}: Valid TVA rate (0-100%) is required` 
        });
      }
    }

    const devisData = {
      ...req.body,
      devisId: devisId.trim(),
      createdBy: req.user.id
    };

    const devis = await Devis.create(devisData);
    
    // Get user info
    const user = await User.findById(devis.createdBy);
    devis.createdBy = user ? { id: user.id, name: user.name, email: user.email } : null;

    res.status(201).json({
      ...devis,
      message: 'Devis created successfully'
    });
  } catch (error) {
    console.error('Error creating devis:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update devis
// @route   PUT /api/devis/:id
// @access  Private
const updateDevis = async (req, res) => {
  try {
    const devis = await Devis.findById(req.params.id);
    
    if (!devis) {
      return res.status(404).json({ message: 'Devis not found' });
    }

    // If devisId is being updated, check for duplicates
    if (req.body.devisId && req.body.devisId.trim() !== devis.devisId) {
      const existingDevis = await Devis.findOne({ devisId: req.body.devisId.trim() });
      
      if (existingDevis && existingDevis.id !== parseInt(req.params.id)) {
        return res.status(400).json({ 
          message: 'Devis number already exists. Please choose a different number.' 
        });
      }
    }

    const updatedDevis = await Devis.update(req.params.id, req.body);
    
    // Get user info
    const user = await User.findById(updatedDevis.createdBy);
    updatedDevis.createdBy = user ? { id: user.id, name: user.name, email: user.email } : null;

    res.json({
      ...updatedDevis,
      message: 'Devis updated successfully'
    });
  } catch (error) {
    console.error('Error updating devis:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete devis
// @route   DELETE /api/devis/:id
// @access  Private
const deleteDevis = async (req, res) => {
  try {
    const devis = await Devis.findById(req.params.id);
    
    if (!devis) {
      return res.status(404).json({ message: 'Devis not found' });
    }

    await Devis.delete(req.params.id);
    res.json({ message: 'Devis deleted successfully' });
  } catch (error) {
    console.error('Error deleting devis:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update devis status
// @route   PATCH /api/devis/:id/status
// @access  Private
const updateDevisStatus = async (req, res) => {
  try {
    const { status } = req.query;
    
    if (!['draft', 'sent', 'accepted', 'rejected', 'expired'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updatedDevis = await Devis.update(req.params.id, { status });

    if (!updatedDevis) {
      return res.status(404).json({ message: 'Devis not found' });
    }

    res.json({
      ...updatedDevis,
      message: `Devis status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating devis status:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Export devis to Excel
// @route   GET /api/devis/:id/export
// @access  Private
const exportDevisToExcel = async (req, res) => {
  try {
    console.log('Export requested for devis ID:', req.params.id); // Debug log
    
    const devis = await Devis.findById(req.params.id);
    
    if (!devis) {
      console.log('Devis not found with ID:', req.params.id); // Debug log
      return res.status(404).json({ message: 'Devis not found' });
    }

    console.log('Found devis:', devis.devisId); // Debug log

    // Create a new workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Devis');

    // Set column widths
    worksheet.columns = [
      { width: 6 },   // A - N°
      { width: 30 },  // B - Désignation  
      { width: 10 },  // C - Qté
      { width: 12 },  // D - P.U.H.T
      { width: 12 },  // E - Taux TVA
      { width: 14 },  // F - Mont. H.T
      { width: 14 },  // G - Mont. TVA
      { width: 14 }   // H - Mont. T.T.C
    ];

    // Add BAM Logo - Use correct path for portable version
    const logoPath = process.env.NODE_ENV === 'production' 
      ? path.join(__dirname, '../../client/dist/images/bam-logo.png')  // Portable version
      : path.join(__dirname, '../../client/public/images/bam-logo.png'); // Development

    if (fs.existsSync(logoPath)) {
      try {
        const logoImageId = workbook.addImage({
          filename: logoPath,
          extension: 'png',
        });
        
        worksheet.addImage(logoImageId, {
          tl: { col: 0, row: 0 },
          ext: { width: 80, height: 60 }
        });
        
        console.log('Devis logo added successfully');
      } catch (logoError) {
        console.warn('Could not add devis logo:', logoError.message);
        // Try alternative paths
        const altPaths = [
          path.join(__dirname, '../../client/public/images/bam-logo.png'),
          path.join(__dirname, '../../../client/public/images/bam-logo.png'),
          path.join(process.cwd(), 'client/public/images/bam-logo.png')
        ];
        
        for (const altPath of altPaths) {
          if (fs.existsSync(altPath)) {
            try {
              const altLogoImageId = workbook.addImage({
                filename: altPath,
                extension: 'png',
              });
              
              worksheet.addImage(altLogoImageId, {
                tl: { col: 0, row: 0 },
                ext: { width: 80, height: 60 }
              });
              
              console.log('Devis logo added from alternative path:', altPath);
              break;
            } catch (altError) {
              console.warn('Alternative logo path failed:', altPath, altError.message);
            }
          }
        }
      }
    } else {
      console.warn('Devis logo file not found at:', logoPath);
    }

    // Company Header - REMOVE BLUE BACKGROUND
    worksheet.mergeCells('B1:H3');
    worksheet.getCell('B1').value = 'BAM - Société de Menuiserie\nTél: 98920969/56100055 | Email: ste.menuiserie.bam@gmail.com | Sfax,gremda km9';
    worksheet.getCell('B1').font = { size: 12, bold: true, color: { argb: 'FF1F4E79' } };
    worksheet.getCell('B1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    // REMOVED: Blue background fill
    worksheet.getCell('B1').fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFFFF' } // WHITE BACKGROUND instead of blue
    };

    // Add row heights
    worksheet.getRow(1).height = 25;
    worksheet.getRow(2).height = 25;
    worksheet.getRow(3).height = 25;

    // OUTER RECTANGLE: A4 to G13 - Create border around the entire information section
    for (let row = 4; row <= 13; row++) {
      for (let col = 1; col <= 8; col++) {
        const cell = worksheet.getCell(row, col);
        
        // Add border only to the outer edges of the rectangle
        const border = {};
        if (row === 4) border.top = { style: 'medium', color: { argb: 'FF000000' } };
        if (row === 13) border.bottom = { style: 'medium', color: { argb: 'FF000000' } };
        if (col === 1) border.left = { style: 'medium', color: { argb: 'FF000000' } };
        if (col === 8) border.right = { style: 'medium', color: { argb: 'FF000000' } };
        
        if (Object.keys(border).length > 0) {
          cell.border = { ...cell.border, ...border };
        }
      }
    }

    // Document title (inside the rectangle)
    worksheet.mergeCells('A5:G5');
    worksheet.getCell('A5').value = 'DEVIS';
    worksheet.getCell('A5').font = { size: 20, bold: true, color: { argb: 'FF1F4E79' } };
    worksheet.getCell('A5').alignment = { horizontal: 'center' };

    // Get devis number
    const devisNumber = devis.devisId;

    // RECTANGLE 1: Devis info (A7:B8) - COMPACT
    worksheet.getCell('A7').value = `Devis N° ${devisNumber}`;
    worksheet.getCell('A7').font = { bold: true };
    worksheet.getCell('A8').value = `Devis valide 2 mois`;
    worksheet.getCell('A8').font = { bold: true };

    // Add rectangle border around devis info (A7:B8)
    for (let row = 7; row <= 8; row++) {
      for (let col = 1; col <= 2; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          ...cell.border, // Keep outer rectangle borders
          top: row === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 8 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 2 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEEF7FF' }
        };
      }
    }

    // RECTANGLE 2: Date and company info (E7:G9) - COMPACT
    worksheet.getCell('E7').value = `Date: ${new Date(devis.createdAt).toLocaleDateString('fr-FR')}`;
    worksheet.getCell('E7').font = { bold: true };
    worksheet.getCell('E8').value = 'T.V.A: 1734057 FAM 000';
    worksheet.getCell('E8').font = { bold: true, size: 9 };
    worksheet.getCell('E9').value = 'RIB BIAT: 08046020011000322540';
    worksheet.getCell('E9').font = { bold: true, size: 9 };

    // Add rectangle border around company info (E7:G9)
    for (let row = 7; row <= 9; row++) {
      for (let col = 5; col <= 7; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          ...cell.border, // Keep outer rectangle borders
          top: row === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 9 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 5 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F9FA' }
        };
      }
    }

    // RECTANGLE 3: Client Information (A11:D12) - More compact format
    worksheet.getCell('A11').value = `Client: ${devis.client_name}`;
    worksheet.getCell('A11').font = { bold: true };
    worksheet.getCell('A12').value = `Adresse: ${devis.client_address}`;
    worksheet.getCell('A12').font = { bold: true };


    // Add rectangle border around client info (A11:D12)
    for (let row = 11; row <= 12; row++) {
      for (let col = 1; col <= 4; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          ...cell.border, // Keep outer rectangle borders
          top: row === 11 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: row === 12 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 4 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFEF7E0' }
        };
      }
    }

    // RECTANGLE 4: Project Information (E11:G13) - FIXED display
  

    // Table headers (row 16)
    const headerRow = 16;
    const headers = ['N°', 'Désignation', 'Qté', 'P.U.H.T', 'Taux TVA', 'Mont. H.T', 'Mont. TVA', 'Mont. T.T.C'];
    
    headers.forEach((header, index) => {
      const cell = worksheet.getCell(headerRow, index + 1);
      cell.value = header;
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4F81BD' }
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
      };
    });

    // Add items (starting from row 17)
    const itemsStartRow = 17;
    // FIX: Check if items is already an array or needs parsing
    let items;
    if (typeof devis.items === 'string') {
      try {
        items = JSON.parse(devis.items || '[]');
      } catch (parseError) {
        console.error('Error parsing items JSON:', parseError);
        items = [];
      }
    } else if (Array.isArray(devis.items)) {
      items = devis.items;
    } else {
      console.warn('Items is neither string nor array:', typeof devis.items, devis.items);
      items = [];
    }

    console.log('Items to process:', items); // Debug log

    items.forEach((item, index) => {
      const row = itemsStartRow + index;
      
      // Add safety checks for item properties
      worksheet.getCell(row, 1).value = index + 1;
      worksheet.getCell(row, 2).value = item.designation || '';
      worksheet.getCell(row, 3).value = parseFloat(item.quantity) || 0;
      worksheet.getCell(row, 4).value = parseFloat(item.unitPriceHT) || 0;
      worksheet.getCell(row, 5).value = (parseFloat(item.tvaRate) || 0) / 100;
      worksheet.getCell(row, 6).value = parseFloat(item.totalHT) || 0;
      worksheet.getCell(row, 7).value = parseFloat(item.totalTVA) || 0;
      worksheet.getCell(row, 8).value = parseFloat(item.totalTTC) || 0;

      // Format and borders for each cell
      for (let col = 1; col <= 8; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF000000' } },
          left: { style: 'thin', color: { argb: 'FF000000' } },
          bottom: { style: 'thin', color: { argb: 'FF000000' } },
          right: { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        if (col === 1) cell.alignment = { horizontal: 'center' };
        if (col === 2) cell.alignment = { horizontal: 'left' };
        if (col >= 3) cell.alignment = { horizontal: 'right' };
        
        if (col === 3) cell.numFmt = '0.00';
        if (col === 4 || col >= 6) cell.numFmt = '#,##0.000';
        if (col === 5) cell.numFmt = '0.00%';
      }
    });

    // Totals section (in a box on the right)
    const totalsStartRow = itemsStartRow + items.length + 2;
    const totalsData = [
      ['TOTAL H.T:', devis.totalHT || 0],
      ['FODEC (1%):', (devis.totalHT || 0) * 0.01],
      ['Net à payer H.T:', ((devis.totalHT || 0) * 1.01)],
      ['TOTAL T.V.A:', devis.totalTVA || 0],
      ['Droit de timbre:', devis.droitTimbre || 1.0],
      ['TOTAL T.T.C:', devis.totalTTC || 0]
    ];

    totalsData.forEach((totalData, index) => {
      const row = totalsStartRow + index;
      const [label, value] = totalData;
      
      worksheet.getCell(row, 7).value = label;
      worksheet.getCell(row, 8).value = value;
      
      worksheet.getCell(row, 7).font = { bold: true };
      worksheet.getCell(row, 8).font = { bold: true };
      worksheet.getCell(row, 8).numFmt = '#,##0.000';
      worksheet.getCell(row, 7).alignment = { horizontal: 'right' };
      worksheet.getCell(row, 8).alignment = { horizontal: 'right' };
      
      if (index === totalsData.length - 1) {
        worksheet.getCell(row, 7).font = { bold: true, size: 12, color: { argb: 'FF1F4E79' } };
        worksheet.getCell(row, 8).font = { bold: true, size: 12, color: { argb: 'FF1F4E79' } };
        worksheet.getCell(row, 8).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFE4B5' }
        };
      }
      
      // Add borders to totals
      for (let col = 7; col <= 8; col++) {
        const cell = worksheet.getCell(row, col);
        cell.border = {
          top: index === 0 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          bottom: index === totalsData.length - 1 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          left: col === 7 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } },
          right: col === 8 ? { style: 'medium', color: { argb: 'FF000000' } } : { style: 'thin', color: { argb: 'FF000000' } }
        };
        
        if (index !== totalsData.length - 1) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF0F8FF' }
          };
        }
      }
    });

    // ADD: French amount text
    const frenchAmountRow = totalsStartRow + totalsData.length + 2;
    const totalTTC = devis.totalTTC || 0;
    const frenchAmount = convertNumberToFrench(totalTTC);
    
    worksheet.mergeCells(`A${frenchAmountRow}:H${frenchAmountRow + 1}`);
    worksheet.getCell(`A${frenchAmountRow}`).value = `Arrêté le présent devis à la somme de : ${frenchAmount}`;
    worksheet.getCell(`A${frenchAmountRow}`).font = { bold: true, size: 11, color: { argb: 'FF1F4E79' } };
    worksheet.getCell(`A${frenchAmountRow}`).alignment = { 
      horizontal: 'center', 
      vertical: 'middle', 
      wrapText: true 
    };
    worksheet.getCell(`A${frenchAmountRow}`).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFEF7E0' }
    };
    
    // Add border around the French amount text
    for (let col = 1; col <= 8; col++) {
      const cell1 = worksheet.getCell(frenchAmountRow, col);
      const cell2 = worksheet.getCell(frenchAmountRow + 1, col);
      
      [cell1, cell2].forEach(cell => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1F4E79' } },
          bottom: { style: 'medium', color: { argb: 'FF1F4E79' } },
          left: col === 1 ? { style: 'medium', color: { argb: 'FF1F4E79' } } : { style: 'thin', color: { argb: 'FF1F4E79' } },
          right: col === 8 ? { style: 'medium', color: { argb: 'FF1F4E79' } } : { style: 'thin', color: { argb: 'FF1F4E79' } }
        };
      });
    }

    // Validity and signature section
    const validityRow = frenchAmountRow + 4;
    
    // Signature section (moved down)
    const signatureRow = validityRow + 2;
    worksheet.getCell(`A${signatureRow}`).value = 'Signature et cachet:';
    worksheet.getCell(`A${signatureRow}`).font = { bold: true };

    worksheet.getCell(`F${signatureRow}`).value = 'Signature client:';
    worksheet.getCell(`F${signatureRow}`).font = { bold: true };

    // Add notes if present
    if (devis.notes || devis.projectDescription) {
      const notesRow = signatureRow + 3;
      worksheet.getCell(`A${notesRow}`).value = 'Observations:';
      worksheet.getCell(`A${notesRow}`).font = { bold: true };
      
      worksheet.mergeCells(`A${notesRow + 1}:H${notesRow + 2}`);
      worksheet.getCell(`A${notesRow + 1}`).value = devis.notes || devis.projectDescription;
      worksheet.getCell(`A${notesRow + 1}`).alignment = { 
        horizontal: 'left', 
        vertical: 'top', 
        wrapText: true 
      };
    }

    console.log('Professional Excel file generated successfully'); // Debug log

    // Set response headers for Excel download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Devis_${devisNumber}.xlsx`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Error exporting devis to Excel:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllDevis,
  getDevis,
  createDevis,
  updateDevis,
  deleteDevis,
  updateDevisStatus,
  exportDevisToExcel
};