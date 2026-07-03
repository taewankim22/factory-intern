import Modal from '@/ui/modal/modal';
import DropzoneArea from '@/ui/dropzone-area';
import { useState } from 'react';
import { parseExcelFile, ExcelRowModel } from '@/utils/excel-parser';
import { ProductCreateExcelModel } from '@/types/data-model';
import Toast from '@/ui/toast';
import { WarningCircle } from '@phosphor-icons/react';
import { useToast, useCreateProduct, useCreateMaterial } from '@/hooks';
import Spinner from '@/ui/spinner';
import { useTranslations } from 'next-intl';

interface ExcelUploadModalProps {
  onClose: () => void;
  type?: 'product' | 'material';
  onSuccess?: (hasDuplicates?: boolean) => void;
}

type ExcelColumnKeyType =
  | 'productName'
  | 'materialName'
  | 'productCode'
  | 'materialCode'
  | 'specification'
  | 'unit'
  | 'currentStock'
  | 'minStock'
  | 'avgProductionTime'
  | 'note';

const EXCEL_COLUMN_ALIASES: Record<ExcelColumnKeyType, string[]> = {
  productName: ['품목명', 'Product Name', 'Tên sản phẩm', 'उत्पादनको नाम'],
  materialName: [
    '자재명',
    'Material Name',
    'Tên nguyên vật liệu',
    'सामग्रीको नाम',
  ],
  productCode: ['품목코드', 'ProductCode', 'Mã sản phẩm', 'उत्पादन कोड'],
  materialCode: [
    '자재코드',
    'MaterialCode',
    'Mã nguyên vật liệu',
    'सामग्री कोड',
  ],
  specification: ['규격', 'Specification', 'Quy cách', 'विशेषता'],
  unit: ['단위', 'Unit', 'Đơn vị', 'एकाइ'],
  currentStock: [
    '현재 재고',
    'Current Stock',
    'Tồn kho hiện tại',
    'हालको मौज्दात',
  ],
  minStock: ['최소 재고', 'Min Stock', 'Tồn kho tối thiểu', 'न्यूनतम मौज्दात'],
  avgProductionTime: [
    '평균 생산 시간(초)',
    'Average Cycle Time (sec)',
    'Thời gian chu kỳ trung bình (giây)',
    'औसत चक्र समय (सेकेन्ड)',
  ],
  note: ['비고', 'Note', 'Notes', 'Ghi chú', 'टिप्पणी'],
};

const ExcelUploadModal = ({
  onClose,
  type = 'product',
  onSuccess,
}: ExcelUploadModalProps) => {
  const t = useTranslations('stock.material.modals.excelUpload');
  // 엑셀 파일의 헤더는 로케일에 따라 동적으로 설정
  const excelColumns = {
    productName: t('excelColumns.productName'),
    materialName: t('excelColumns.materialName'),
    productCode: t('excelColumns.productCode'),
    materialCode: t('excelColumns.materialCode'),
    specification: t('excelColumns.specification'),
    unit: t('excelColumns.unit'),
    currentStock: t('excelColumns.currentStock'),
    minStock: t('excelColumns.minStock'),
    avgProductionTime: t('excelColumns.avgProductionTime'),
    note: t('excelColumns.note'),
  };

  const getCellValue = (row: ExcelRowModel, key: ExcelColumnKeyType) => {
    const headers = [excelColumns[key], ...EXCEL_COLUMN_ALIASES[key]];
    const uniqueHeaders = Array.from(new Set(headers));

    for (const header of uniqueHeaders) {
      const value = row[header];
      if (value !== undefined && value !== null) {
        return value;
      }
    }

    return '';
  };

  const [hasFiles, setHasFiles] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [subtext, setSubtext] = useState(t('errors.tryAgain'));

  const { isToastOpen, isVisible, showToast } = useToast();
  const { createProduct } = useCreateProduct();
  const { createMaterial } = useCreateMaterial();

  const handleComplete = async (files: File[]) => {
    if (files && files.length > 0) {
      try {
        setIsProcessing(true);
        const file = files[0];
        const data = await parseExcelFile(file);

        // 파일 파싱 후 바로 제품 등록 처리
        await handleUpload(data);
      } catch (err) {
        // handleUpload에서 이미 에러 처리를 했으므로 여기서는 파일 파싱 에러만 처리
        if (err instanceof Error) {
          // 에러 메시지를 번역 키로 매핑
          let errorKey = 'unknownError';
          if (
            err.message.includes('업로드할 데이터가 없습니다') ||
            err.message.includes('No data to upload')
          ) {
            errorKey = 'noDataToUpload';
          } else if (
            err.message.includes('엑셀 파일 파싱에 실패했습니다') ||
            err.message.includes('Failed to parse')
          ) {
            errorKey = 'parseFailed';
          } else if (
            err.message.includes('파일 읽기에 실패했습니다') ||
            err.message.includes('Failed to read')
          ) {
            errorKey = 'fileReadFailed';
          }
          setSubtext(
            t(`errors.${errorKey}`) + ' ' + t('errors.checkFileAndRetry')
          );
          setHasFiles(false);
          showToast();
        }
        // handleUpload의 에러는 handleUpload 내부에서 처리됨
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const onFileUpload = (hasFiles: boolean) => {
    setHasFiles(hasFiles);
  };

  const handleUpload = async (data: ExcelRowModel[]) => {
    const dataToProcess = data;

    try {
      // 숫자 추출 함수
      const extractNumber = (value: unknown): number => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
          // 문자열에서 숫자만 추출 (소수점 포함)
          const match = value.match(/\d+\.?\d*/);
          return match ? parseFloat(match[0]) : 0;
        }
        return 0;
      };

      // 정수 필드는 반올림 처리
      const extractRoundedInt = (value: unknown): number => {
        const num = extractNumber(value);
        return Math.round(num);
      };

      // 원본 데이터에서 비어있는 데이터가 있는지 확인 (모든 필드가 비어있는 행은 제외)
      const hasEmptyData = dataToProcess.some((row) => {
        const name = String(
          getCellValue(row, type === 'product' ? 'productName' : 'materialName')
        );
        const code = String(
          getCellValue(row, type === 'product' ? 'productCode' : 'materialCode')
        );
        const spec = String(getCellValue(row, 'specification'));
        const unit = String(getCellValue(row, 'unit'));

        // 모든 필드가 비어있으면 건너뛰기 (자재/제품에 따라 다른 기준)
        let isAllEmpty = false;
        if (type === 'material') {
          // 자재: 자재명, 자재 코드, 규격, 단위, 현재 재고, 최소 재고 모두 비어있어야 함
          const currentStock = String(getCellValue(row, 'currentStock')).trim();
          const minStock = String(getCellValue(row, 'minStock')).trim();
          isAllEmpty =
            name.trim() === '' &&
            code.trim() === '' &&
            spec.trim() === '' &&
            unit.trim() === '' &&
            currentStock === '' &&
            minStock === '';
        } else {
          // 제품: 제품명, 제품 코드, 규격, 단위, 현재 재고, 평균 생산 시간(초), 특이 사항 모두 비어있어야 함
          const currentStock = String(getCellValue(row, 'currentStock')).trim();
          const avgProductionTime = String(
            getCellValue(row, 'avgProductionTime')
          ).trim();
          const note = String(getCellValue(row, 'note')).trim();
          isAllEmpty =
            name.trim() === '' &&
            code.trim() === '' &&
            spec.trim() === '' &&
            unit.trim() === '' &&
            currentStock === '' &&
            avgProductionTime === '' &&
            note === '';
        }

        if (isAllEmpty) {
          return false; // 빈 행은 검증에서 제외
        }

        // 빈 행이 아닌 경우에만 필수 필드 검증
        return (
          name.trim() === '' ||
          code.trim() === '' ||
          unit.trim() === '' ||
          spec.trim() === ''
        );
      });

      // 비어있는 데이터가 있으면 토스트 표시하고 멈춤
      if (hasEmptyData) {
        setSubtext(
          type === 'product'
            ? t('errors.requiredFields.product')
            : t('errors.requiredFields.material')
        );
        showToast();
        return;
      }

      // 빈 행을 필터링하는 함수
      const isEmptyRow = (row: ExcelRowModel) => {
        const name = String(
          getCellValue(row, type === 'product' ? 'productName' : 'materialName')
        ).trim();
        const code = String(
          getCellValue(row, type === 'product' ? 'productCode' : 'materialCode')
        ).trim();
        const spec = String(getCellValue(row, 'specification')).trim();
        const unit = String(getCellValue(row, 'unit')).trim();

        if (type === 'material') {
          const currentStock = String(getCellValue(row, 'currentStock')).trim();
          const minStock = String(getCellValue(row, 'minStock')).trim();
          return (
            name === '' &&
            code === '' &&
            spec === '' &&
            unit === '' &&
            currentStock === '' &&
            minStock === ''
          );
        } else {
          const currentStock = String(getCellValue(row, 'currentStock')).trim();
          const avgProductionTime = String(
            getCellValue(row, 'avgProductionTime')
          ).trim();
          const note = String(getCellValue(row, 'note')).trim();
          return (
            name === '' &&
            code === '' &&
            spec === '' &&
            unit === '' &&
            currentStock === '' &&
            avgProductionTime === '' &&
            note === ''
          );
        }
      };

      // 빈 행을 제외하고 엑셀 데이터를 ProductCreateExcelModel 형식으로 변환
      const productData = dataToProcess
        .filter((row) => !isEmptyRow(row))
        .map((row) => {
          const name = String(
            getCellValue(
              row,
              type === 'product' ? 'productName' : 'materialName'
            )
          ).trim();
          const code = String(
            getCellValue(
              row,
              type === 'product' ? 'productCode' : 'materialCode'
            )
          ).trim();
          const unit = String(getCellValue(row, 'unit')).trim();
          const spec = String(getCellValue(row, 'specification')).trim();
          const currentStock = extractRoundedInt(
            getCellValue(row, 'currentStock')
          );
          const avgProductionTime =
            type === 'product'
              ? extractRoundedInt(getCellValue(row, 'avgProductionTime'))
              : null;
          const minStock =
            type === 'material'
              ? extractRoundedInt(getCellValue(row, 'minStock'))
              : null;
          const note = String(getCellValue(row, 'note')).trim();

          return {
            name,
            code,
            unit,
            spec,
            ...(currentStock > 0 ? { current_stock: currentStock } : {}),
            ...(type === 'product' &&
            avgProductionTime !== null &&
            avgProductionTime > 0
              ? { average_production_time: avgProductionTime }
              : {}),
            ...(type === 'material' && minStock !== null && minStock > 0
              ? { min_stock: minStock }
              : {}),
            ...(type === 'product' && note ? { note } : {}),
          };
        });

      if (productData.length === 0) {
        setSubtext(
          t('errors.noDataToUpload') + ' ' + t('errors.checkFileAndRetry')
        );
        showToast();
        return;
      }

      const result =
        type === 'product'
          ? await createProduct(productData as ProductCreateExcelModel[])
          : await createMaterial(productData as ProductCreateExcelModel[]);

      if (result.success) {
        let message = '';
        if (type === 'product') {
          // 제품: result.message
          if (
            'message' in result &&
            typeof (result as { message?: unknown }).message === 'string'
          ) {
            message = (result as { message?: string }).message ?? '';
          }
        } else {
          // 자재: result.data.message
          const { data } = result as { data?: { message?: unknown } };
          const { message: dataMessage } = (data || {}) as {
            message?: unknown;
          };
          if (typeof dataMessage === 'string') {
            message = dataMessage;
          }
        }

        // 중복된 코드가 있다는 메시지가 포함되면 상위 컴포넌트에 알림
        if (message && message.includes(t('duplicateCheck.keyword'))) {
          onClose();
          onSuccess?.(true); // 중복 코드가 있음을 알림
        } else {
          onClose();
          onSuccess?.(false); // 중복 코드가 없음을 알림
        }
      } else {
        if (result.error.includes(t('duplicateCheck.alreadyExists'))) {
          // [] 안의 자재 코드 추출
          const codeMatch = result.error.match(/\[([^\]]+)\]/);
          const extractedCode = codeMatch ? codeMatch[1] : '';
          setSubtext(
            t('errors.codeAlreadyExists', {
              code: extractedCode,
              type:
                type === 'product'
                  ? t('excelColumns.productCode')
                  : t('excelColumns.materialCode'),
            })
          );
        } else {
          setSubtext(result.error + ' ' + t('errors.tryAgain'));
        }
        showToast();
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : t('errors.unknownError');
      setSubtext(errorMessage + ' ' + t('errors.tryAgain'));
      showToast();
      // 에러를 다시 throw하지 않음 (handleComplete의 catch로 전파되지 않도록)
    }
  };

  const getTitle = () => {
    if (hasFiles) {
      return t('title.hasFiles');
    }
    return type === 'product'
      ? t('title.noFiles.product')
      : t('title.noFiles.material');
  };

  const getSubtitle = () => {
    if (hasFiles) {
      return t('subtitle.hasFiles');
    }
    return t('subtitle.noFiles');
  };

  return (
    <>
      <Modal
        title={getTitle()}
        subtitle={getSubtitle()}
        onClose={onClose}
        width="w-[600px]"
      >
        <div className="mt-3">
          {isProcessing ? (
            <div className="flex justify-center items-center h-50">
              <Spinner />
            </div>
          ) : (
            <DropzoneArea
              onClose={onClose}
              fileCount={1}
              onComplete={handleComplete}
              onFileUpload={onFileUpload}
              accept={{
                'application/vnd.ms-excel': ['.xls'],
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
                  ['.xlsx'],
                'application/excel': ['.xls', '.xlsx'],
                'application/vnd.apple.numbers': ['.numbers'],
                'text/csv': ['.csv'],
                'application/csv': ['.csv'],
              }}
            />
          )}
        </div>
      </Modal>

      {isToastOpen && (
        <Toast
          text={
            type === 'product'
              ? t('toast.productRegistrationFailed')
              : t('toast.materialRegistrationFailed')
          }
          subtext={subtext}
          type="red"
          isVisible={isVisible}
          icon={<WarningCircle size={20} className="text-red" />}
        />
      )}
    </>
  );
};

export default ExcelUploadModal;
