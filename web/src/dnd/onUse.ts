//import toast from "react-hot-toast";
import { fetchNui } from '../utils/fetchNui';
import { Slot } from '../typings';
import { playUse } from '../solrp/sounds';

export const onUse = (item: Slot) => {
  //toast.success(`Use ${item.name}`);
  playUse(item.name);
  fetchNui('useItem', item.slot);
};
