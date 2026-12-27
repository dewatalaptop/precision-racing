from PIL import Image
n=['dekat_depan','dekat_samping','dekat_belakang','dekat_atas'];im=Image.new('RGB',(1920,888))
for i,f in enumerate(n): im.paste(Image.open(f'uji-foto/{f}.png').convert('RGB').resize((960,444)),(i%2*960,i//2*444))
im.save('uji-foto/lembar.png')
